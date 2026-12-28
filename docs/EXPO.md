# Expo web migration

[Issue #20](https://github.com/Cwagne17/the-story/issues/20) covers the broader transition. This increment targets desktop and mobile browsers. Expo SDK 58 registers the React root in `index.ts` through React Native Web. Metro exports a single-page web application. The atlas has one route, so it does not need a router or a server. The existing manifest, icons and safe-area viewport are linked from `public/index.html`. The manifest supports installation. Offline map tiles and Scripture caching are outside this change.

## Run and verify

Use Node 24 and Python 3. Run `npm ci` and `npm run dev`. Use `EXPO_PUBLIC_STORY_STUDIO=1 npm run build` to reproduce the editor-enabled export, then `npm start -- 3000` to serve `out/` on localhost. `npm run build:static` is the deployment alias. Only public configuration belongs in `EXPO_PUBLIC_*` variables. Keep build switches in sync with [development](DEVELOPMENT.md) and [deployment](DEPLOYMENT.md).

1. Run lint, type checking and unit tests. Check SDK dependencies with `npx expo install --check`.
2. Export with Studio and exercise the [browser suite](DEVELOPMENT.md), including the live map check. Verify the opening view, pan and zoom, place search and selection, chapter navigation, timeline changes, Studio recovery and JSON round trips. Test keyboard focus, Escape, small-screen sheets and reduced motion. Keep existing terrain and water query parameters. This migration adds no new deep links.
3. Verify the manifest, icons, MapLibre module worker, geographic files, chapter files and lazy Studio chunk on the static origin. Pull requests build an export without publishing. After a separately authorized merge, verify the main deployment and repeat smoke checks on the public domain. Roll back by deploying the previous verified revision with its own publishing script.

## Frontend conventions

The reference projects were selected from the maintainer's existing React repositories. `chriswagner.dev` uses a shared UI directory alongside feature components, including buttons, filters and browser accessibility tests. `momentum` separates renderer components, typed application logic and test tooling. Adopt these patterns while preserving the atlas visual system.

- Use PascalCase component files and named exports, typed props and event callbacks. Keep shared controls in `app/components/ui` and feature composition in the atlas, Scripture and Studio directories. Use shared CSS tokens and preserve native web semantics, visible focus and meaningful accessible names.
- Keep state in the closest owner. Atlas selection and mode transitions belong to the controller. MapLibre owns the map canvas and React owns the controls. Keep data conversion and selection rules independent of the view.
- Use Expo flat ESLint and strict TypeScript. Follow the existing two-space indentation, double quotes and trailing commas. Test data rules with the Node and Python suites, behavior and screen sizes with Playwright.

## Reusing components

| Task | Start with |
| --- | --- |
| Add an action or toolbar menu | `ui/Button`, `ui/Icon` and `ui/Dropdown`. Buttons default to ordinary actions. Use an explicit submit button for forms. The toolbar controls which dropdown is open. |
| Search or select a result | `ui/SearchField` with `useCombobox` for lists. Pass typed results and a selection callback. Atlas results wrap and region results stop at the ends. Use `ui/LookupForm` for a single reference or coordinate entry. |
| Display Scripture | Compose `scripture/ScriptureReader` with `ChapterPicker`, `ChapterNavigation`, `TranslationPicker`, `ScriptureText` and `VerseActions`. Keep text, notes and numbering in the provider. |
| Edit a scene | Use `studio/ObjectTable` with `PlaceEditor`, `RouteEditor` or `RegionEditor`. Place and route selection share `PlaceSearch`. Region selection uses `RegionPicker`. Commit changes through Studio so undo and file recovery apply. |
| Render map objects | Supply an `AtlasMapScene`. The map hook wires events once and delegates marker drawing and picking to `lib/atlas/markerLayers.ts` and region and route rendering to `lib/atlas/sceneLayers.ts`. |

Paths above are relative to `app/components/` for UI and `app/` for map logic.

## Later native work

The Expo configuration enables web only. HTML controls, CSS, dialogs, browser storage and file handling, and MapLibre GL JS are web dependencies. Before adding native targets, provide platform adapters for the map, controls, file access and storage, safe areas, and asset URLs. Reuse the scene model, Scripture provider contract, source attribution and date rules. Validate gestures, camera framing, accessibility, large datasets and deep links on iOS and Android devices before claiming support.
