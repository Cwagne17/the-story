# Shared map scene plan

Issue [#2 — Shared Map Scene Architecture](https://github.com/Cwagne17/the-story/issues/2) covers the shared map contract and its first integration. The existing story catalog is the first consumer. The historical timeline and Bible-first exploration are represented by test fixtures.

## Contract

- `AtlasMapScene` is serializable and describes what the map shows. The caller owns scene identity, narrative, Scripture references, and when to activate or leave the scene. `StoryScene` composes the map data with its editorial fields.
- The camera accepts bounds with an optional zoom cap or an explicit center and zoom. Both accept bearing and pitch. Omitted orientation uses north-up and flat. The MapLibre adapter owns responsive framing and reduced-motion timing.
- Effective visibility combines user choices with the scene's hidden layers. The controls show this effective state. Closing a scene removes its layer restrictions and leaves the user's choices in place.
- Reference places and region shapes by existing dataset IDs. Keep alternate names, proposed identifications, region label anchors, and display metadata available where used. Represent each schematic route as an ordered sequence of place IDs. Support separate route segments without drawing a line across missing stops. Keep descriptions, citations, and the route explanation in the calling experience.
- Allow an optional opaque historical period ID. Leave the choice of period taxonomy and historical boundary data to the timeline work. An omitted or unresolved period keeps the existing basemap.

## Product behavior

The controller owns the active scene and selection. Activating a scene applies its camera and layers. Users can pan and zoom afterward. A layer toggle or overlay update should not replay the camera. Preserve story behavior when a place is opened or closed, including the temporary camera focus and return to story framing. Leaving a story restores the current Explore defaults, and the atlas Reset action keeps its existing semantics. Future callers own their entry and exit behavior.

## Implementation and verification

1. Define the shared data contract and pure rules for resolving visibility and references. Cover bounds and explicit camera targets, empty highlights, incomplete routes, and optional period metadata with unit tests.
2. Migrate the existing stories and feed only the shared map data into `AtlasMap` and `useAtlasMap`. Keep MapLibre camera calls, responsive padding, overlays, and event registration inside the existing map hook or atlas modules. Retain the story feature flag and existing interaction paths.
3. Exercise the same contract with a timeline fixture for an era and region and a Bible-first fixture for places tied to a passage. Check that both resolve through the same map path without story metadata. Add regression coverage for camera activation and dismissal, layer preferences, schematic routes, and tentative identifications.
4. Run lint, type checking, unit tests, the build, and the story-enabled browser suite. Inspect the atlas at 1440×900 and 390×844, including keyboard dismissal, place focus, region shading, and reduced motion. Run the live-map checks for the real MapLibre rendering path.

## QA walkthrough

1. Enable the catalog with `NEXT_PUBLIC_ATLAS_STORIES=1 npm run dev`. In Explore, turn off one marker group.
2. Open **Nahum**. Check the region shading, turn it off and back on, and confirm the camera stays put. Open **Elkosh (proposed)**, then dismiss the details and check that the story framing returns.
3. Exit the story. Check that the atlas returns to its default framing and the marker-group preference from Explore is restored. On mobile, use the **Explore** tab or **Return to atlas**.
4. Open **The journey of Abraham** and move from **Haran** to **Canaan**. Check that the camera and dashed route follow the active stage.

Story Studio, the redesigned player, timeline UI, Bible-first navigation, and historical boundary datasets have their own scope.
