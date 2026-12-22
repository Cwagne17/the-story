import { App, CfnOutput, CfnParameter, Duration, RemovalPolicy, SecretValue, Stack, type Environment } from "aws-cdk-lib";
import * as auth from "aws-cdk-lib/aws-cognito";
import * as api from "aws-cdk-lib/aws-apigatewayv2";
import { HttpUserPoolAuthorizer } from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as ddb from "aws-cdk-lib/aws-dynamodb";
import * as s3 from "aws-cdk-lib/aws-s3";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";

export function addLibrary(app: App, data: Stack, table: ddb.Table, env: Environment, origin: string) {
  table.addGlobalSecondaryIndex({
    indexName: "ByOwner",
    partitionKey: { name: "owner", type: ddb.AttributeType.STRING },
    sortKey: { name: "updated", type: ddb.AttributeType.STRING },
  });
  const bucket = new s3.Bucket(data, "PrivateStories", {
    blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    enforceSSL: true,
    encryption: s3.BucketEncryption.S3_MANAGED,
    objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
    removalPolicy: RemovalPolicy.RETAIN,
    lifecycleRules: [{ prefix: "incoming/", expiration: Duration.days(1) }],
    cors: [{ allowedOrigins: [origin], allowedHeaders: ["Content-Type"], allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST] }],
  });
  new CfnOutput(data, "StoryBucket", { value: bucket.bucketName });

  const identity = new Stack(app, "TheStoryAuth", { env, terminationProtection: true });
  const pool = new auth.UserPool(identity, "Readers", {
    featurePlan: auth.FeaturePlan.ESSENTIALS,
    selfSignUpEnabled: true,
    signInAliases: { email: true },
    autoVerify: { email: true },
    accountRecovery: auth.AccountRecovery.EMAIL_ONLY,
    deletionProtection: true,
    removalPolicy: RemovalPolicy.RETAIN,
  });
  const domain = pool.addDomain("Login", {
    cognitoDomain: { domainPrefix: "the-story-" + env.account },
    managedLoginVersion: auth.ManagedLoginVersion.NEWER_MANAGED_LOGIN,
  });
  const param = (id: string) => new CfnParameter(identity, id, { type: "String", minLength: 1 }).valueAsString;
  const secret = (jsonField: string) => SecretValue.secretsManager("the-story/social", { jsonField });
  const google = new auth.UserPoolIdentityProviderGoogle(identity, "Google", {
    userPool: pool, clientId: param("GoogleClientId"), clientSecretValue: secret("googleSecret"),
    scopes: ["openid", "email", "profile"], attributeMapping: { email: auth.ProviderAttribute.GOOGLE_EMAIL },
  });
  const apple = new auth.UserPoolIdentityProviderApple(identity, "Apple", {
    userPool: pool, clientId: param("AppleServicesId"), teamId: param("AppleTeamId"),
    keyId: param("AppleKeyId"), privateKeyValue: secret("applePrivateKey"),
    scopes: ["email"], attributeMapping: { email: auth.ProviderAttribute.APPLE_EMAIL },
  });
  const providers = auth.UserPoolClientIdentityProvider;
  const client = pool.addClient("Browser", {
    generateSecret: false, preventUserExistenceErrors: true, enableTokenRevocation: true,
    supportedIdentityProviders: [providers.COGNITO, providers.GOOGLE, providers.APPLE],
    oAuth: {
      flows: { authorizationCodeGrant: true }, scopes: [auth.OAuthScope.OPENID, auth.OAuthScope.EMAIL],
      callbackUrls: [origin + "/"], logoutUrls: [origin + "/"],
    },
  });
  client.node.addDependency(google, apple);
  new auth.CfnManagedLoginBranding(identity, "LoginPage", {
    clientId: client.userPoolClientId, userPoolId: pool.userPoolId, useCognitoProvidedValues: true,
  });
  new CfnOutput(identity, "Issuer", { value: pool.userPoolProviderUrl });
  new CfnOutput(identity, "LoginUrl", { value: domain.baseUrl() });
  new CfnOutput(identity, "ClientId", { value: client.userPoolClientId });

  const service = new Stack(app, "TheStoryLibrary", { env });
  const handler = new NodejsFunction(service, "Stories", {
    entry: "infra/stories.ts", runtime: Runtime.NODEJS_22_X, memorySize: 512,
    timeout: Duration.seconds(20), bundling: { bundleAwsSDK: true, minify: true },
    environment: { TABLE: table.tableName, BUCKET: bucket.bucketName },
    logGroup: new LogGroup(service, "Logs", { retention: RetentionDays.ONE_WEEK }),
  });
  table.grant(handler, "dynamodb:GetItem", "dynamodb:Query", "dynamodb:PutItem", "dynamodb:DeleteItem");
  bucket.grantPut(handler, "incoming/*");
  bucket.grantPut(handler, "stories/*");
  bucket.grantRead(handler);
  bucket.grantDelete(handler);
  const http = new api.HttpApi(service, "Api", {
    corsPreflight: { allowOrigins: [origin], allowHeaders: ["Authorization", "Content-Type"], allowMethods: [api.CorsHttpMethod.POST] },
  });
  http.addRoutes({
    path: "/library", methods: [api.HttpMethod.POST], integration: new HttpLambdaIntegration("StoriesApi", handler),
    authorizer: new HttpUserPoolAuthorizer("Readers", pool, { userPoolClients: [client] }),
    authorizationScopes: ["openid"],
  });
  new CfnOutput(service, "LibraryUrl", { value: http.apiEndpoint + "/library" });
}
