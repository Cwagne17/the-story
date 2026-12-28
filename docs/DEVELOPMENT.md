# Development

Use Node.js 24 and npm. Python 3 is required for [historical data generation](CLIOPATRIA.md) during development and builds, as well as Scripture conversion and tests. From the repository root:

```bash
npm ci
npm run dev
```

Open `http://localhost:8081` or the address printed by Expo. See [Expo web](EXPO.md) for the platform and component boundaries. The npm scripts copy the MapLibre worker assets before starting or building. The version-controlled atlas and Scripture assets are available to local development without a separate data service.

## Configuration

- `EXPO_PUBLIC_ATLAS_STORIES=1` enables the existing story catalog locally or at build time. The public site's setting is managed by its GitHub Actions repository variable.
- `EXPO_PUBLIC_SCRIPTURE_ASSET_BASE` overrides the default `/scripture` asset root at build time. A separate origin needs CORS for the application origin. See the [Scripture data contract](SCRIPTURE.md).
- The [deployment guide](DEPLOYMENT.md) covers AWS, Cloudflare, and GitHub Actions.

## Story Studio

Development includes [Studio](STORY_STUDIO.md). The menu is gated in optimized builds by `EXPO_PUBLIC_STORY_STUDIO=1`. Run `EXPO_PUBLIC_STORY_STUDIO=1 npm run test:e2e -- --project=desktop-chromium --project=iphone-webkit` for the authoring and reader checks. The browser tests exercise JSON round trips, map selection, recovery and explicit repeat saves. Chromium uses a real origin-private file handle in place of the native operating system picker.

## Map scenes

The story catalog uses the shared `AtlasMapScene` contract. See the [map scene plan](MAP_SCENE_PLAN.md) for camera framing, layer precedence, and a QA walkthrough for the existing stories.

## Validation

```bash
npm exec -- playwright install chromium firefox webkit
npm run lint
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build:static
```

The browser suite builds a production Expo web export with Stories enabled. It covers desktop Chromium, Firefox and WebKit, Android Chromium, and iPhone WebKit in portrait, landscape, and a 320 × 568 viewport. Its regular atlas tests use deterministic tile and image responses. The optional real-map smoke test can run locally:

```bash
PLAYWRIGHT_LIVE_MAP=1 npm run test:e2e -- --project=desktop-chromium --grep @live
```

Run `npm exec -- playwright show-report` to inspect the local browser report, screenshots, and failure traces. GitHub Actions runs lint, type checking, and unit tests. Controls have isolated visual baselines, and whole-page screenshots are diagnostic. Verify Safari's software keyboard, native toolbar, safe-area behavior, and installation on a physical iPhone when those surfaces change.

## Data and contributions

Geographic source data lives in `data/`. Run `npm run data:build` to regenerate the OpenBible-derived files in `public/data/` when the source or conversion changes. Keep uncertainty and attribution in derived records.

See [Scripture data](SCRIPTURE.md) for conversion, editions, and licensing. Before opening a pull request, read [AGENTS.md](../AGENTS.md), run the applicable checks, and update the [changelog](../CHANGELOG.md) for meaningful changes. Use [GitHub Issues](https://github.com/Cwagne17/the-story/issues) for feature and bug tracking.
