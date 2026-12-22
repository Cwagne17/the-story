import { addLibrary } from "./library";
import { App, ArnFormat, CfnOutput, RemovalPolicy, Stack, Tags } from "aws-cdk-lib";
import { Certificate, CertificateValidation } from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import { S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import { CfnSubscription } from "aws-cdk-lib/aws-pricingplanmanager";
import * as s3 from "aws-cdk-lib/aws-s3";
import { CfnWebACL } from "aws-cdk-lib/aws-wafv2";

const app = new App();
const env = { account: "813095727297", region: "us-east-1" };
const domain = "thestory.chriswagner.dev";

Tags.of(app).add("Project", "TheStory");
Tags.of(app).add("Environment", "production");
Tags.of(app).add("ManagedBy", "CDK");

const certificates = new Stack(app, "TheStoryCertificate", {
  env,
  terminationProtection: true,
  description: "Public ACM certificate for the production Story atlas.",
});
const certificate = new Certificate(certificates, "SiteCertificate", {
  domainName: domain,
  certificateName: `The Story Production - ${domain}`,
  validation: CertificateValidation.fromDns(),
});
new CfnOutput(certificates, "CertificateArn", {
  value: certificate.certificateArn,
  description: "Public ACM certificate managed by this stack in us-east-1.",
});

const site = new Stack(app, "TheStoryProduction", {
  env,
  terminationProtection: true,
  description: "Private S3 and CloudFront hosting for the production Story atlas.",
});

const bucket = new s3.Bucket(site, "SiteBucket", {
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  encryption: s3.BucketEncryption.S3_MANAGED,
  enforceSSL: true,
  objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
  removalPolicy: RemovalPolicy.RETAIN,
});
Tags.of(bucket).add("Name", "The Story Production Site");

const webAcl = new CfnWebACL(site, "SiteWebAcl", {
  scope: "CLOUDFRONT",
  description: "Web ACL for The Story production CloudFront Free plan.",
  defaultAction: { allow: {} },
  visibilityConfig: {
    cloudWatchMetricsEnabled: false,
    metricName: "TheStoryProduction",
    sampledRequestsEnabled: false,
  },
});
Tags.of(webAcl).add("Name", "The Story Production Web ACL");
const distribution = new cloudfront.Distribution(site, "SiteDistribution", {
  defaultRootObject: "index.html",
  webAclId: webAcl.attrArn,
  comment: `The Story production atlas (${domain})`,
  domainNames: [domain],
  certificate,
  minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
  defaultBehavior: {
    origin: S3BucketOrigin.withOriginAccessControl(bucket),
    viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
    cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
  },
  errorResponses: [403, 404].map((httpStatus) => ({
    httpStatus,
    responseHttpStatus: 404,
    responsePagePath: "/404.html",
  })),
});
Tags.of(distribution).add("Name", "The Story Production Distribution");

const freePlan = new CfnSubscription(site, "CloudFrontFreePlan", {
  planFamily: "CloudFront",
  planTier: "FREE",
  resourceArns: [distribution.distributionArn, webAcl.attrArn],
});

const githubIssuer = "token.actions.githubusercontent.com";
const githubProvider = new iam.OidcProviderNative(site, "GitHubOidc", {
  url: `https://${githubIssuer}`,
  clientIds: ["sts.amazonaws.com"],
});
Tags.of(githubProvider).add("Name", "GitHub Actions OIDC");
const publisher = new iam.Role(site, "SitePublisher", {
  roleName: "TheStoryGitHubPublisher",
  description: "Publishes The Story production static site from GitHub Actions on main.",
  assumedBy: new iam.OpenIdConnectPrincipal(githubProvider, {
    StringEquals: {
      [`${githubIssuer}:aud`]: "sts.amazonaws.com",
      [`${githubIssuer}:sub`]: "repo:Cwagne17@70287489/the-story@1334124732:ref:refs/heads/main",
    },
  }),
  inlinePolicies: {
    PublishStaticSite: new iam.PolicyDocument({
      statements: [
        new iam.PolicyStatement({
          actions: ["cloudformation:DescribeStacks"],
          resources: [site.formatArn({
            service: "cloudformation",
            resource: "stack",
            resourceName: `${site.stackName}/*`,
            arnFormat: ArnFormat.SLASH_RESOURCE_NAME,
          })],
        }),
        new iam.PolicyStatement({ actions: ["s3:ListBucket"], resources: [bucket.bucketArn] }),
        new iam.PolicyStatement({
          actions: ["s3:PutObject", "s3:AbortMultipartUpload"],
          resources: [bucket.arnForObjects("*")],
        }),
        new iam.PolicyStatement({
          actions: ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"],
          resources: [distribution.distributionArn],
        }),
      ],
    }),
  },
});
Tags.of(publisher).add("Name", "The Story GitHub Publisher");

new CfnOutput(site, "SiteBucketName", { value: bucket.bucketName });
new CfnOutput(site, "DistributionId", { value: distribution.distributionId });
new CfnOutput(site, "CloudFrontDomain", { value: distribution.distributionDomainName });
new CfnOutput(site, "SiteUrl", { value: `https://${domain}`, description: "Production site URL." });
new CfnOutput(site, "CloudFrontPlanStatus", { value: freePlan.attrStatus });
new CfnOutput(site, "PublisherRoleArn", { value: publisher.roleArn });

// Keep the existing table identity and single-story primary key.
const database = new Stack(app, "TheStoryDatabase", {
  env,
  terminationProtection: true,
  description: "Private story storage for the production Story atlas.",
});
const table = new dynamodb.Table(database, "Table", {
  partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  deletionProtection: true,
  removalPolicy: RemovalPolicy.RETAIN,
});
Tags.of(table).add("Name", "The Story Production Data");
new CfnOutput(database, "TableName", { value: table.tableName });

addLibrary(app, database, table, env, "https://" + domain);
