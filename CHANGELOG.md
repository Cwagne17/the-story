# Changelog

Meaningful user-facing changes are recorded here following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- In-app Scripture reading for place and story references, with chapter navigation, publisher footnotes, and a saved BSB or WEB translation preference.
- Version-controlled BSB and WEB chapter assets with checksum-verified import and validation.
- Browser, social preview, and home-screen branding using the supplied icons and a standalone web app manifest.
- A product roadmap, issue backlog, and documentation on Scripture sources and development.
- Browser and visual regression coverage for desktop and mobile atlas interactions.
- A static AWS deployment workflow and the production CloudFront custom domain.

### Changed

- Story scenes include sources and map notes. The catalog distinguishes proposed locations, traditional sites, regional reference points, and schematic routes.

- The story catalog uses shared map scenes for camera framing, featured places, region shading, and schematic routes.
- A top-right Stories & timeline button opens a shared desktop drawer for the catalog, story scenes, and Scripture. The atlas centers search and frames scenes in the map area beside the drawer. Stories with more than four scenes get a scrollable tab row and previous and next scene controls.
- The Scripture title row shows a compact translation picker. Whole-chapter references open with previous and next chapter controls, and translation details are available on demand.
- Featured places open beside their map pins while the desktop story stays visible. Search works with the drawer open, and keyboard shortcuts provide access to the same places as map markers.

- The README introduces the atlas, its mission, and the live application.
- Mobile navigation uses an uncluttered header, dedicated search, and a responsive place sheet.
- Map and overlay dismissal distinguish intentional taps from pan and zoom gestures.
- Mobile marker density follows zoom using the existing place categories.

### Fixed

- Map resizing and mobile viewport handling accommodate portrait and landscape layouts and keep controls within the safe area.
