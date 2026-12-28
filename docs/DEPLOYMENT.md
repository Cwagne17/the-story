# Production deployment

The Story exports to `out/` with `npm run build:static`. CloudFront serves the files over HTTPS from a private S3 bucket using Origin Access Control. AWS CDK manages the infrastructure in account `813095727297`, region `us-east-1`. Atlas data ships as static assets in the same release as the app.

The public build sets `EXPO_PUBLIC_STORY_STUDIO=1` to include the local editor. Use the same flag for a manual static build with Studio. No server-side storage is required.

## Cost

- CloudFront uses the $0/month flat-rate Free plan. It includes 1 million monthly requests, 100 GB of transfer, and 5 GB of S3 Standard storage credits. S3 requests and storage beyond the credit can still be billed separately. The included WAF ACL starts with an allow policy. [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/) · [Flat-rate plan details](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html)
- Cloudflare hosts DNS. The AWS stack uses no Route 53 hosted zone or application compute. CDK bootstrapping uses no customer-managed KMS key.
- Site releases keep old web bundles so a browser holding an older page can still load them. S3 storage grows as unique chunks accumulate. Deployments use standard GitHub-hosted Linux runners for this public repository.

## Infrastructure and site releases

Run the infrastructure commands from the repository root using Node.js 24, the AWS CLI, and the `wagner-production` SSO profile. Bootstrap once per account and region.

```bash
aws sso login --profile wagner-production
aws sts get-caller-identity --profile wagner-production
npm ci
npm exec -- cdk bootstrap aws://813095727297/us-east-1 \
  --profile wagner-production --no-bootstrap-customer-key --termination-protection
npm exec -- cdk deploy TheStoryCertificate --profile wagner-production
npm exec -- cdk deploy TheStoryProduction --profile wagner-production
```

The `CloudFrontDomain` output is the initial public hostname. Confirm the plan is active in CloudFront after creating the stack.

Once `.github/workflows/deploy.yml` is on `main`, a push to `main` or a manual run from `main` builds and publishes the site. The publishing job uses GitHub OIDC and the role created by CDK. Its trust policy matches this repository's immutable GitHub subject for `main`. The role can read this stack's outputs, upload site objects to its bucket, and invalidate this distribution. Infrastructure changes use the AWS SSO profile and a separate CDK deployment. [GitHub OIDC in AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)

To publish a checked-out revision with AWS SSO, use the same script as the workflow.

```bash
npm run build:static
AWS_PROFILE=wagner-production bash scripts/publish-site.sh
```

The script uploads content-hashed Expo bundles under `_expo/static/` first, then the other assets, then HTML. It waits for CloudFront to finish invalidation. To roll back the site, rebuild and publish a known-good revision or revert the release commit on `main`.

Production builds enable the story catalog by default. Studio also enables the story catalog. To disable both in a deployment, remove the Studio flag from the build step and set the GitHub Actions repository variable `NEXT_PUBLIC_ATLAS_STORIES` (mapped to `EXPO_PUBLIC_ATLAS_STORIES` by the workflow) to `0`. To preview Stories locally, run `EXPO_PUBLIC_ATLAS_STORIES=1 npm run dev`. The flag is applied at build time.

## Cloudflare custom domain

1. Deploy `TheStoryCertificate` to request a public ACM certificate for `thestory.chriswagner.dev` in `us-east-1`. On first deployment, the stack waits for DNS validation. While it runs, open the pending certificate in ACM to get the validation CNAME.
2. Add the ACM validation CNAME to the `chriswagner.dev` zone in Cloudflare with proxy status **DNS only**. If flattening is configured for all CNAME records, exclude the ACM validation record from flattening. Keep the record in place so ACM renews the certificate automatically while it is in use. [ACM DNS validation](https://docs.aws.amazon.com/acm/latest/userguide/dns-validation.html)
3. Once the certificate stack completes, deploy `TheStoryProduction`. CDK attaches the certificate and the custom hostname to the CloudFront distribution. [CloudFront alternate domain names](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html)
4. Set the `thestory` CNAME to the `CloudFrontDomain` stack output with proxy status **DNS only**.

## Resource tracking and billing

CDK labels taggable project resources with `Project=TheStory`, `Environment=production`, and `ManagedBy=CDK`. Resources with display names or descriptions identify their purpose in the AWS console. Activate `Project` and `Environment` in **Billing and Cost Management → Cost allocation tags** to use them in billing reports. Newly applied keys can take up to 24 hours to appear for activation. For the CloudFront flat-rate plan, billing reports use tags on the distribution. [Activating cost allocation tags](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/activating-tags.html) · [Flat-rate plan cost tracking](https://docs.aws.amazon.com/PricingPlanManager/latest/UserGuide/monitoring-costs.html)

## Optional DynamoDB

`TheStoryDatabase` is a separate stack. It defines a Standard table with a string `id` partition key, one provisioned read unit, one provisioned write unit, and deletion protection. Confirm the key matches the access pattern before deploying it with `npm exec -- cdk deploy TheStoryDatabase --profile wagner-production`. The DynamoDB free tier includes 25 provisioned read capacity units, 25 provisioned write capacity units, and 25 GB of Standard storage. Consider other DynamoDB usage in the account when checking available allowance. [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/)

For occasional administrative writes, use the AWS Console or CLI through SSO. Grant a scoped IAM Identity Center permission set the item actions it needs on the table ARN. For edits from the site, use a Cognito user pool, an API Gateway HTTP API with a JWT authorizer, and a Lambda function. Lambda validates inputs, checks ownership or editor permissions, and writes through a role scoped to the table. Browser code sends the user's access token to the API. [API Gateway JWT authorizers](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html)
