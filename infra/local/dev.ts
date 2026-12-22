import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { CreateTableCommand, DescribeTableCommand, DynamoDBClient, waitUntilTableExists } from "@aws-sdk/client-dynamodb";
import { CreateBucketCommand, HeadBucketCommand, PutBucketCorsCommand, PutBucketLifecycleConfigurationCommand, S3Client } from "@aws-sdk/client-s3";
import { createRemoteJWKSet, jwtVerify } from "jose";
import config from "./config.json";

const host = "127.0.0.1";
const origin = "http://127.0.0.1:8732";
const login = "http://127.0.0.1:9229";
const issuer = login + "/" + config.pools[0].id;
const clientId = config.pools[0].clients[0].clientId;
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks.json"));
const Bucket = "story-development";
const TableName = "Stories";
const apiPort = 18733;

// Install local-only credentials and endpoints before loading the Lambda module.
const local = {
  AWS_ACCESS_KEY_ID: "localstory", AWS_SECRET_ACCESS_KEY: "development-only-story",
  AWS_REGION: "us-east-1", AWS_EC2_METADATA_DISABLED: "true",
  AWS_ENDPOINT_URL_S3: "http://127.0.0.1:19000", AWS_ENDPOINT_URL_DYNAMODB: "http://127.0.0.1:18000",
  BUCKET: Bucket, TABLE: TableName,
};
for (const key of Object.keys(process.env)) if (key.startsWith("AWS_")) delete process.env[key];
Object.assign(process.env, local);

async function initialize() {
  const s3 = new S3Client({ forcePathStyle: true });
  const db = new DynamoDBClient({});
  try {
    await s3.send(new HeadBucketCommand({ Bucket }));
  } catch (e) {
    if (!(e instanceof Error && e.name === "NotFound")) throw e;
    await s3.send(new CreateBucketCommand({ Bucket }));
  }
  await s3.send(new PutBucketCorsCommand({ Bucket, CORSConfiguration: {
    CORSRules: [{ AllowedOrigins: [origin], AllowedHeaders: ["Content-Type"], AllowedMethods: ["POST","GET"] }],
  } }));
  await s3.send(new PutBucketLifecycleConfigurationCommand({ Bucket, LifecycleConfiguration: {
    Rules: [{ ID: "staging", Status: "Enabled", Filter: { Prefix: "incoming/" }, Expiration: { Days: 1 } }],
  } }));
  try {
    await db.send(new DescribeTableCommand({ TableName }));
  } catch (e) {
    if (!(e instanceof Error && e.name === "ResourceNotFoundException")) throw e;
    await db.send(new CreateTableCommand({
      TableName, BillingMode: "PAY_PER_REQUEST",
      AttributeDefinitions: ["id","owner","updated"].map(AttributeName => ({ AttributeName, AttributeType: "S" })),
      KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
      GlobalSecondaryIndexes: [{ IndexName: "ByOwner", Projection: { ProjectionType: "ALL" },
        KeySchema: [{ AttributeName: "owner", KeyType: "HASH" }, { AttributeName: "updated", KeyType: "RANGE" }] }],
    }));
  }
  await waitUntilTableExists({ client: db, maxWaitTime: 45, minDelay: 1, maxDelay: 3 }, { TableName });
}

async function main() {
  for (let attempt = 0; ; attempt++) {
    try {
      const discovery = await fetch(issuer + "/.well-known/openid-configuration");
      if (!discovery.ok || (await discovery.json()).issuer !== issuer) throw Error("Unexpected local Cognito issuer");
      await initialize();
      break;
    } catch (error) {
      if (attempt >= 12) throw error;
      if (!attempt) console.log("Waiting for local services…", (error as Error).message);
      await wait(1000);
    }
  }
  const { handler } = await import("../stories");
  const server = createServer(async (req, res) => {
    if (req.url !== "/library") return res.writeHead(404).end();
    if (req.headers.origin && req.headers.origin !== origin) return res.writeHead(403).end();
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "POST");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    if (req.method !== "POST") return res.writeHead(405).end();
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    const verified = token && await jwtVerify(token, keys, {
      issuer, algorithms: ["RS256"], requiredClaims: ["exp","sub","client_id","token_use","scope"],
    }).catch(() => null);
    const claims = verified ? verified.payload : undefined;
    const scopes = typeof claims?.scope === "string" ? claims.scope.split(" ") : [];
    if (claims?.client_id !== clientId || claims.token_use !== "access" || !claims.sub || !scopes.includes("openid")) {
      return res.writeHead(401).end();
    }
    try {
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) return res.writeHead(413).end();
      }
      const jwt = { claims: { sub: claims.sub, token_use: claims.token_use }, scopes };
      const result = await handler({ body, requestContext: { authorizer: { jwt } } });
      res.writeHead(result.statusCode, result.headers).end(result.body);
    } catch {
      res.writeHead(500).end();
    }
  });
  server.listen(apiPort, host, () => {
    console.log("Local Library API ready on port", apiPort);
    const web = spawn("npm", ["run", "dev", "--", "--hostname", host, "--port", "8732"], {
      stdio: "inherit", env: { ...process.env,
        NEXT_PUBLIC_STORY_CLIENT: clientId, NEXT_PUBLIC_STORY_LOGIN: login, NEXT_PUBLIC_STORY_ISSUER: issuer,
        NEXT_PUBLIC_STORY_LIBRARY: "http://" + host + ":" + apiPort + "/library",
      },
    });
    web.on("exit", code => { server.close(); process.exitCode = code ?? 0; });
    for (const signal of ["SIGINT","SIGTERM"] as const) process.once(signal, () => { web.kill(signal); server.close(); });
  });
}
main().catch(error => { console.error(error); process.exitCode = 1; });
