# Private story library

The public catalog and Scripture remain static. Guests can read featured stories, edit locally and import/export Studio v1 JSON. Only a deliberate save to My Stories uploads local work. Shared links, public uploads and moderation remain out of scope (#14).

## Storage and permissions

- Reuse TheStoryDatabase and its string id key. Keep the table identity, switch to on-demand billing and index by owner and update time for paginated lists. Lists are eventually consistent. Read one story by id with a consistent read and check the owner's Cognito subject before returning anything. Never accept an owner from a browser.
- TheStoryAuth owns long-lived user identities independently of API code. Google, Apple and verified email/password use Cognito managed login and an authorization code with PKCE. Each provider identity is distinct unless explicitly linked. No implicit merging by email.
- TheStoryLibrary exposes an authenticated HTTP API. Verify issuer, app client, access token and scope. Only the Lambda role accesses the private bucket and metadata. Keep the site publisher separate. Use short-lived signed S3 requests to keep 8 MB JSON files out of Lambda HTTP payloads. Limit uploaded size, validate draft structure and save a new immutable file before conditionally advancing the metadata revision. Refuse stale updates and deletes. Never log tokens, signed URLs or story contents.
- Expire staged uploads after one day. On replacement or deletion remove superseded files. Service interruptions between metadata and object operations can leave orphans. Reconcile unreferenced files against consistent table reads before production rollout. Account removal must delete owned stories before removing the Cognito identity. Keep the data stack protected against accidental stack deletion. No recycling bin, public read grants or permanent AWS keys in the browser.

## Cost envelope

In us-east-1 at 1 GB stored, 1,000 saves and 10,000 reads per month, expect cents for S3 Standard storage and requests, DynamoDB on-demand metadata (including index writes), HTTP API and short Lambda invocations at typical draft sizes. Cognito Essentials includes up to 10,000 eligible direct/social monthly active users across the account or organization. Budget separately for the provider secret, Apple Developer membership, email, data transfer, abuse and logs. This is an estimate, not a spending cap. Set billing alerts before deployment. See [S3](https://aws.amazon.com/s3/pricing/), [DynamoDB](https://aws.amazon.com/dynamodb/pricing/), [Cognito](https://aws.amazon.com/cognito/pricing/) and [Secrets Manager](https://aws.amazon.com/secrets-manager/pricing/).

## Activation

The existing certificate and site stacks do not need to be replaced. CDK synthesis creates templates locally. The website deployment workflow does not deploy stacks or create provider accounts.

1. Register a [Google web OAuth client](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-social-idp-google.html) and an [Apple Services ID](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-social-idp-apple.html) linked to an Apple app ID. The Cognito domain in this account is `the-story-813095727297.auth.us-east-1.amazoncognito.com`. Both providers return to `https://the-story-813095727297.auth.us-east-1.amazoncognito.com/oauth2/idpresponse`. Cognito redirects the browser back to `https://thestory.chriswagner.dev/`. Confirm domain availability before registration.
2. In Secrets Manager in us-east-1, create a JSON secret named `the-story/social` with keys `googleSecret` and `applePrivateKey`. Use the Google client secret and Apple's signing key in Cognito's required format. Keep these out of Git, shell history, build variables and browser storage. Secret rotation requires a corresponding provider update in Cognito.
3. Review the CDK diff and costs. After approval, deploy TheStoryDatabase, then TheStoryAuth with CloudFormation parameters GoogleClientId, AppleServicesId, AppleTeamId and AppleKeyId, then TheStoryLibrary. Use the SSO profile described in [Deployment](DEPLOYMENT.md). Verify email delivery limits and sender configuration before opening registration.
4. Set the following non-secret GitHub Actions repository variables from the stack outputs. Rebuild the static site. Without all four, the site remains local-only.

| Variable | Output |
| --- | --- |
| NEXT_PUBLIC_STORY_ISSUER | TheStoryAuth.Issuer |
| NEXT_PUBLIC_STORY_LOGIN | TheStoryAuth.LoginUrl |
| NEXT_PUBLIC_STORY_CLIENT | TheStoryAuth.ClientId |
| NEXT_PUBLIC_STORY_LIBRARY | TheStoryLibrary.LibraryUrl |

5. Test email verification, password reset, both social providers, a private save, another browser opening that story, a conflicting edit, isolation between two users, deletion and sign-out. Signed links can remain valid for up to 60 seconds for downloads or 120 seconds for staging. Sign-out ends this tab’s app session and redirects to Cognito logout. It does not sign out of the upstream social provider. The browser uses session storage and refreshes expired access tokens on demand.

## Local development with real storage

Start Docker Desktop or a Docker Engine with Compose v2, then run from the repository root with Node 24.

```sh
npm ci
npm run dev:library
```

Use [http://127.0.0.1:8732/](http://127.0.0.1:8732/). The exact host and port matter for OAuth redirects and CORS. Stop any existing Next dev process for this checkout first. The regular `npm run dev` still works without containers. No AWS profile, provider credentials, production bucket or hosted user pool is needed.

1. Choose Sign in from the hamburger menu. On phones, use Stories. Pick Alice or Ben on the emulator page. These seeded identities are disposable. The [local Cognito emulator](https://amaingot.github.io/cognito-local/oidc/authorization/) offers account selection in place of upstream social login, password entry and email verification.
2. After returning to My Stories, close the drawer and enter Studio. Use the story title menu to save to My Stories. Edits now sync. Return to Library, reopen, sign out and try the second account to test ownership.
3. In another terminal run `npm run test:library` with Playwright Chromium and WebKit installed. This suite uses the running services directly, creates unique test drafts and deletes them on success. It can leave test data after an interrupted run.
4. Press Ctrl+C in the dev terminal to stop the API and Next.js. Run `npm run library:down` to stop the containers. Docker named volumes retain users, signing keys, metadata and private JSON between starts.

| Service | Loopback port | Role |
| --- | --- | --- |
| local-cognito | 9229 | OAuth authorization code, PKCE, signed tokens and JWKS |
| RustFS | 19000 | Private story bucket, form uploads and signed downloads |
| DynamoDB Local | 18000 | Stories table and ByOwner index |
| Local HTTP adapter | 18733 | POST /library with JWT checks, calling the same Lambda handler |
| Next dev | 8732 | Browser app |

The launcher clears inherited AWS environment settings in its own process, sets development credentials and directs both AWS SDK clients to loopback. The browser accepts HTTP object URLs only for this RustFS origin during development. Compose runs a one-shot ownership adjustment on the DynamoDB volume to let the non-root database process write SQLite files. The adapter verifies issuer, signature, client, access-token type, expiry and scope. It does not simulate API Gateway quotas, IAM, Lambda cold starts or production email and social-provider behavior. Keep these local services off public networks.

## Isolated browser validation

Run `npx cdk synth --quiet` without AWS credentials. For Playwright, use these **test-only** endpoints. The test intercepts login, API and S3 traffic. Never use these values for deployment.

```sh
NEXT_PUBLIC_STORY_ISSUER=https://issuer.example.test \
NEXT_PUBLIC_STORY_LOGIN=https://login.example.test \
NEXT_PUBLIC_STORY_CLIENT=browser \
NEXT_PUBLIC_STORY_LIBRARY=https://api.example.test/library \
NEXT_PUBLIC_STORY_STUDIO=1 npm run test:e2e -- -g Library --project=desktop-chromium --project=iphone-webkit
```
