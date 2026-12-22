import assert from "node:assert/strict";
import test from "node:test";
import { DynamoDBDocumentClient, DeleteCommand, GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { handler } from "../../infra/stories";
import { blankStory } from "../../app/lib/studio/story";

const id = crypto.randomUUID();
const actor = "reader-1";
const invoke = (body: unknown, token = "access") => handler({
  requestContext: { authorizer: { jwt: { scopes: ["openid"], claims: { sub: actor, token_use: token } } } },
  body: JSON.stringify(body),
});

test("Library scopes the metadata query and rejects caller-supplied owners or ID tokens", async t => {
  const db = t.mock.method(DynamoDBDocumentClient.prototype, "send", async (command: QueryCommand) => {
    assert.ok(command instanceof QueryCommand);
    assert.deepEqual(command.input.ExpressionAttributeValues, { ":owner": actor });
    return { Items: [] };
  });
  assert.equal((await invoke({ action: "list" }, "id")).statusCode, 401);
  assert.equal((await invoke({ action: "list", owner: "somebody" })).statusCode, 400);
  assert.equal((await invoke({ action: "list" })).statusCode, 200);
  assert.equal(db.mock.callCount(), 1);
});

test("Library refuses other readers' files before contacting S3", async t => {
  t.mock.method(DynamoDBDocumentClient.prototype, "send", async (command: GetCommand) => {
    assert.ok(command instanceof GetCommand);
    return { Item: { id, owner: "reader-2", key: "private" } };
  });
  const objects = t.mock.method(S3Client.prototype, "send", async () => {});
  for (const body of [
    { action: "open", id },
    { action: "delete", id, revision: 1 },
    { action: "save", upload: id, target: { id, revision: 1 } },
  ]) assert.equal((await invoke(body)).statusCode, 404);
  assert.equal(objects.mock.callCount(), 0);
});

test("Library rejects stale saves and deletes, cleaning up only the losing upload", async t => {
  const removed: string[] = [];
  let fresh: string | undefined;
  let body = "{}";
  t.mock.method(S3Client.prototype, "send", async (command: GetObjectCommand | DeleteObjectCommand | PutObjectCommand) => {
    if (command instanceof GetObjectCommand) {
      assert.equal(command.input.Key, "incoming/" + actor + "/" + id);
      return { Body: { transformToString: async () => body }, ContentLength: body.length };
    }
    if (command instanceof PutObjectCommand) fresh = command.input.Key;
    if (command instanceof DeleteObjectCommand) removed.push(command.input.Key!);
  });
  t.mock.method(DynamoDBDocumentClient.prototype, "send", async (command: GetCommand | PutCommand | DeleteCommand) => {
    if (command instanceof GetCommand) return { Item: { id, owner: actor, key: "current" } };
    assert.equal(command.input.ConditionExpression, "#owner = :owner AND revision = :rev");
    assert.deepEqual(command.input.ExpressionAttributeValues, { ":owner": actor, ":rev": 1 });
    throw Object.assign(Error(), { name: "ConditionalCheckFailedException" });
  });
  const save = { action: "save", upload: id, target: { id, revision: 1 } };
  assert.equal((await invoke(save)).statusCode, 400);
  assert.equal(fresh, undefined);
  body = JSON.stringify(blankStory());
  assert.equal((await invoke(save)).statusCode, 409);
  assert.equal((await invoke({ action: "delete", id, revision: 1 })).statusCode, 409);
  assert.ok(fresh);
  assert.deepEqual(removed, [fresh]);
});
