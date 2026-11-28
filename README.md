This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy to AWS

See the [production deployment guide](docs/DEPLOYMENT.md) for CDK, GitHub Actions, Cloudflare DNS, and the optional DynamoDB table.

## Testing the atlas

```bash
npm ci
npm exec -- playwright install chromium firefox webkit
npm run lint
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build:static
```

The browser suite starts a production Next.js build with Stories enabled so it can verify the feature while production keeps its current flag setting. It covers desktop Chromium, Firefox, and WebKit, Android Chromium, and iPhone WebKit in portrait, a 320 × 568 viewport, and landscape. The suite supplies deterministic tile and photo responses for the atlas tests. Run `PLAYWRIGHT_LIVE_MAP=1 npm run test:e2e -- --project=desktop-chromium --grep @live` to check real OpenFreeMap tiles and atlas data.

Open the reports and screenshots with `npm exec -- playwright show-report`. The suite compares isolated navigation and search screenshots and captures entire atlas states for visual review. CI uploads reports, screenshots, and traces on failure. The viewport tests emulate mobile browsers. Use a physical iPhone to verify Safari toolbar transitions, the software keyboard, and multi-touch gestures.
