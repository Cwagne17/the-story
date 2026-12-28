# Shared map scene plan

Issue [#2 — Shared Map Scene Architecture](https://github.com/Cwagne17/the-story/issues/2) covers the shared map contract and its first integration. The existing story catalog is the first consumer. The [historical timeline](CLIOPATRIA.md) and Story Studio also use the shared contract. Bible-first exploration is represented by a test fixture.

## Contract

- `AtlasMapScene` is serializable and describes what the map shows. The caller owns scene identity, narrative, Scripture references, and when to activate or leave the scene. `StoryScene` composes the map data with its editorial fields.
- The camera accepts bounds with an optional zoom cap or an explicit center and zoom. Both accept bearing and pitch. Omitted orientation uses north-up and flat. The MapLibre adapter owns responsive framing and reduced-motion timing.
- Effective visibility combines atlas defaults with the scene's hidden layers. Closing a scene restores the default atlas layers.
- Reference places and region shapes by existing dataset IDs. Keep alternate names, proposed identifications, region label anchors, and display metadata available where used. Build schematic lines from ordered place IDs and optional longitude/latitude pairs. Coordinates guide the line without creating stops. Draw a shared stretch once and reuse its junction coordinate for branches. Support separate route segments without drawing a line across missing stops. Keep descriptions, citations, and the route explanation in the calling experience.
- Use `contextPlaces` for smaller reference dots outside the selectable itinerary. Prefer existing place IDs. Supply a sourced label and coordinate when the dataset has no matching site. Use `rivers` to pair existing line geometry IDs with label anchors. Neither overlay adds route stops.
- Allow an optional opaque historical period ID. Dated polity areas resolve independently by year. Timeline scenes retain the working camera until the reader selects a polity. An omitted or unresolved period keeps the existing basemap.

## Product behavior

The controller owns the active scene and selection. Activating a scene applies its camera and layers. Users can pan and zoom afterward. The desktop catalog, story scene, and Scripture reader share a right-side drawer. Opening or returning from Scripture keeps the map's position. Desktop story pins open a card at the marker without moving the camera. Searching for a place keeps the drawer open and focuses the result. Leaving a story restores the Explore defaults.

## Implementation and verification

1. Define the shared data contract and pure rules for resolving visibility and references. Cover bounds and explicit camera targets, empty highlights, incomplete routes, and optional period metadata with unit tests.
2. Migrate the existing stories and feed only the shared map data into `AtlasMap` and `useAtlasMap`. Keep MapLibre camera calls, responsive padding, overlays, and event registration inside the existing map hook or atlas modules. Retain the story feature flag and existing interaction paths.
3. Exercise the same contract with a timeline fixture for an era and region and a Bible-first fixture for places tied to a passage. Check that both resolve through the same map path without story metadata. Add regression coverage for camera activation and dismissal, layer preferences, schematic routes, and tentative identifications.
4. Run lint, type checking, unit tests, the build, and the story-enabled browser suite. Inspect the atlas at 1440×900 and 390×844, including keyboard dismissal, place focus, region shading, and reduced motion. Run the live-map checks for the real MapLibre rendering path.

## QA walkthrough

1. Enable the catalog with `NEXT_PUBLIC_ATLAS_STORIES=1 npm run dev`. Open **Stories & timeline** from the desktop header or **Stories** from mobile navigation.
2. Open **The Journey of Abraham** and move from **Haran** to **Canaan**. Check that the camera and dashed route follow the active scene. Routes connect selected stops schematically.
3. Open a Scripture reference and use **Back to story**. Check that the desktop drawer stays in place and the map retains its position.
4. Open **Nahum** and select the Elkosh marker on the map. On desktop, check that the place card opens beside the marker and follows it when you pan. The story stays visible. Search for Babylon with the drawer open and check that selecting the result focuses the map while keeping Nahum open. The shading shows approximate geographic areas.

Story Studio, the redesigned player, timeline UI, Bible-first navigation, and historical boundary datasets have their own scope.
