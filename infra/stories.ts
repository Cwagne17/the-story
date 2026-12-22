import type { APIGatewayEventRequestContextJWTAuthorizer } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { maxBytes, request, storyInfo } from "../app/lib/library/contract";
import { storySchema } from "../app/lib/studio/story";

const s3 = new S3Client({});
// Retrying a committed conditional write could misidentify the winning object as a conflict.
const db = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 1 }));
const Bucket = process.env.BUCKET!;
const TableName = process.env.TABLE!;
const reply = (statusCode: number, body: unknown = {}) => ({
  statusCode, headers: { "content-type": "application/json", "cache-control": "no-store" }, body: JSON.stringify(body),
});

async function discard(Key: string) {
  try {
    await s3.send(new DeleteObjectCommand({ Bucket, Key }));
  } catch {
    console.warn("Story object cleanup pending");
  }
}

type LibraryEvent = {
  body?: string;
  requestContext: { authorizer: APIGatewayEventRequestContextJWTAuthorizer };
};

export async function handler(event: LibraryEvent) {
  const claims = event.requestContext.authorizer?.jwt?.claims;
  const owner = claims?.sub;
  if (typeof owner !== "string" || !owner || claims.token_use !== "access") return reply(401);
  if (!event.body || event.body.length > 2048) return reply(400);
  try {
    const parsed = request.safeParse(JSON.parse(event.body));
    if (!parsed.success) return reply(400);
    const req = parsed.data;
    if (req.action === "list") {
      const result = await db.send(new QueryCommand({
        TableName, IndexName: "ByOwner", KeyConditionExpression: "#owner = :owner",
        ExpressionAttributeNames: { "#owner": "owner" }, ExpressionAttributeValues: { ":owner": owner },
        ScanIndexForward: false, Limit: 30, ExclusiveStartKey: req.cursor && { ...req.cursor, owner },
      }));
      const last = result.LastEvaluatedKey;
      return reply(200, { items: result.Items?.map(row => storyInfo.parse(row)) ?? [],
        cursor: last && { id: last.id, updated: last.updated } });
    }
    if (req.action === "upload") {
      const upload = crypto.randomUUID();
      const post = await createPresignedPost(s3, {
        Bucket, Key: "incoming/" + owner + "/" + upload, Expires: 120,
        Conditions: [["content-length-range", 1, maxBytes]],
      });
      return reply(200, { ...post, upload });
    }
    const target = req.action === "save" ? req.target : req;
    const id = target?.id ?? crypto.randomUUID();
    const previous = target && (await db.send(new GetCommand({
      TableName, Key: { id }, ConsistentRead: true,
    }))).Item;
    if (target && previous?.owner !== owner) return reply(404);
    if (req.action === "open") {
      const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket, Key: previous!.key }), { expiresIn: 60 });
      return reply(200, { url, info: storyInfo.parse(previous) });
    }
    const condition = target && "revision" in target ? {
      ConditionExpression: "#owner = :owner AND revision = :rev",
      ExpressionAttributeNames: { "#owner": "owner" },
      ExpressionAttributeValues: { ":owner": owner, ":rev": target.revision },
    } : { ConditionExpression: "attribute_not_exists(id)" };
    if (req.action === "delete") {
      await db.send(new DeleteCommand({ TableName, Key: { id }, ...condition }));
      await discard(previous!.key);
      return reply(200);
    }
    const incoming = "incoming/" + owner + "/" + req.upload;
    const source = await s3.send(new GetObjectCommand({ Bucket, Key: incoming }));
    if (!source.Body || !source.ContentLength || source.ContentLength > maxBytes) return reply(400);
    const body = await source.Body.transformToString();
    const draft = storySchema.safeParse(JSON.parse(body));
    if (!draft.success) return reply(400);
    const info = {
      id, title: draft.data.title.trim().slice(0, 200) || "Untitled story", updated: new Date().toISOString(),
      scenes: draft.data.scenes.length, revision: (req.target?.revision ?? 0) + 1,
    };
    const key = "stories/" + owner + "/" + id + "/" + crypto.randomUUID() + ".json";
    await s3.send(new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: "application/json", CacheControl: "no-store" }));
    try {
      await db.send(new PutCommand({ TableName, Item: { ...info, owner, key }, ...condition }));
    } catch (error) {
      if (error instanceof Error && error.name === "ConditionalCheckFailedException") await discard(key);
      throw error;
    }
    await discard(incoming);
    if (previous) await discard(previous.key);
    return reply(200, info);
  } catch (error) {
    if (error instanceof SyntaxError) return reply(400);
    if (error instanceof Error && error.name === "ConditionalCheckFailedException") return reply(409);
    return reply(503);
  }
}
