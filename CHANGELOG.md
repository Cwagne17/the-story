# Changelog

Meaningful user-facing changes are recorded here following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- Switched the desktop and mobile website to Expo web, keeping the static atlas, install manifest and browser-based Studio.
- Shared search and keyboard navigation across the atlas and region picker. The Scripture reader and Studio now reuse controls for chapter navigation, map objects and route editing.
- Restored the opening map view as the README preview.

## [0.4.0] - 2026-12-28

### Added

- Explore [Seshat Cliopatria](docs/CLIOPATRIA.md) on a historical timeline from 3400 BCE through 2024 CE. Drag the marker or select the date and type a year without increment controls. Studio lets you search regions by scene year and flags gaps in coverage.

- Browse Timeline and Story Studio highlights after the title screen. Open either feature directly or dismiss the cards for the rest of the tab session.
- Add custom places, color pins, style routes and edit scene objects live. Removing a reference clears its highlights. Studio shows draft recovery beside Save, adds toolbar tooltips and lists pin and route colors in the drawer.

- [Story Studio](docs/STORY_STUDIO.md) in the public atlas menu. Select and highlight verses, attach references, name routes for editing, add places in one click and preview region colors live. Author local stories with Markdown, Scripture references, map cameras, places, routes and custom regions. Open a JSON draft, edit story and scene titles in the top bar, select map objects to remove them and use sliding drawers to read Scripture alongside scene notes. Save updates a linked file where supported or downloads JSON.
- Story citations and geographic caveats now appear inline.
- A bolder atlas title, close-up Landsat vegetation texture and [three contrast levels](docs/TERRAIN.md#water-and-the-nile-delta) for ocean depth shading. Soft (32%) is the default.
- Hand-colored terrain brings out river valleys and mountain ridges. [Compare three palettes](docs/TERRAIN.md) at the same map position.

- **Jesus’s Birth** opens at Luke 2:1–21. One scene brings together the journeys in Luke 2 and Matthew 2, with a possible coastal route near Gaza and Caesarea. Nearby cities and the Nile provide orientation.
- Transparent map scales in miles and kilometers update as you zoom.

### Fixed

- Story text and navigation fit within the desktop reading drawer.
- Mobile story maps now fit the journey above the story sheet.

## [0.2.0] - 2026-12-01

### Added

- A story catalog with four stories and 13 sourced scenes. Scene notes explain proposed locations, traditional sites, regional reference points, and schematic routes.

### Changed

- The desktop catalog, scenes, and Scripture reader share a right-side drawer. Search stays available beside the drawer, and place cards open beside their map pins.
- The Scripture reader has a compact translation picker and chapter navigation suited to whole-chapter and verse references.
- The atlas manages map layer visibility automatically.

### Removed

- The map filter menu and the Scripture copy action.

## [0.1.0] - 2026-11-28

### Added

- In-app Scripture reading for place and story references, with chapter navigation, publisher footnotes, and a saved BSB or WEB translation preference.
- Version-controlled BSB and WEB chapter assets with checksum-verified import and validation.
- Browser, social preview, and home-screen branding using the supplied icons and a standalone web app manifest.
- A product roadmap, issue backlog, and documentation on Scripture sources and development.
- Browser and visual regression coverage for desktop and mobile atlas interactions.
- A static AWS deployment workflow and the production CloudFront custom domain.

### Changed

- The README introduces the atlas, its mission, and the live application.
- Mobile navigation uses an uncluttered header, dedicated search, and a responsive place sheet.
- Map and overlay dismissal distinguish intentional taps from pan and zoom gestures.
- Mobile marker density follows zoom using the existing place categories.

### Fixed

- Map resizing and mobile viewport handling accommodate portrait and landscape layouts and keep controls within the safe area.

[Unreleased]: https://github.com/Cwagne17/the-story/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/Cwagne17/the-story/compare/v0.2.0...v0.4.0
[0.2.0]: https://github.com/Cwagne17/the-story/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Cwagne17/the-story/releases/tag/v0.1.0
