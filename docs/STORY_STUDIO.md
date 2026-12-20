# The Story Studio

Studio is an internal local authoring tool for [#5](https://github.com/Cwagne17/the-story/issues/5). Run `npm run dev` and choose **Studio** from the hamburger menu or the mobile **Stories** menu. Production builds exclude the entry point unless explicitly built with `NEXT_PUBLIC_STORY_STUDIO=1`. The build switch does not authenticate users. Keep enabled builds internal.

![Studio with Luke 2 and the birth study in separate drawers](images/studio.jpg)

[View the mobile scene preview](images/studio-mobile.jpg). The desktop capture shows the Berean Standard Bible. See the [Scripture editions](SCRIPTURE.md), [map credits](TERRAIN.md) and [scene sources](STORY_SOURCES.md).

## Studio feedback and pickup notes

Continue on `studio-atlas-terrain` in [PR #24](https://github.com/Cwagne17/the-story/pull/24), linked to #5 and #23. Keep terrain B and water contrast A. The compact toolbar and sliding drawers from commit `0d78fa8d` were well received.

- Open directly into a wider right drawer. Keep both drawers resizable, with only a book or panel icon on each edge tab. Remove the arrows.
- Separate the wordmark from the actions with a vertical rule. Use icons without captions, keeping accessible names, tooltips and the Unsaved indicator.
- Make the story title editable directly in the toolbar like the centered scene title. Remove Story details, tags and the story short-name form. Preserve imported metadata on save. Keep New story and Open JSON accessible.
- Float two small circular controls on the map, camera on the left and plus on the right. Keep them reachable when the drawer closes.
- Remove the Objects tab. Selecting a place, route or region on the map should reveal a trash icon. Provide compact category icons for keyboard access and overlapping objects.

To resume, run `npm run dev` and choose Studio. Check the default drawer width with Scripture open, the order and position of the map controls, direct renaming and JSON round trips, then select and remove each object type. Check Chromium at 1440×900 and mobile WebKit at 390×844. Keep the editor internal.

## Using the editor

1. Edit the story title directly on the right of the top bar. Its chevron offers **New story** and **Open JSON**. Built-in stories stay in the atlas.
2. The Notes drawer opens at 460 pixels where space permits. Give the scene a full title, short tab name and optional chapter heading. Write Markdown in Notes. Add links as `[source](https://example.org)` and credit a linked image with `![credit](https://example.org/image.jpg)`. Preview asks before loading external images. Raw HTML is disabled.
3. Open the left **Bible** tab, enter a passage and choose **Read**. Attach a passage, or drag across verses and attach the selection. A short selection can start a place search. Confirm which location you mean before adding it. Attaching stores the reference, never a copy of the translation.
4. Use **+** beside the camera to select a place, build a route or label a region. The route editor accepts place searches, pins, empty-map waypoints and typed longitude, latitude pairs. Commit each segment with **Add route** or **Update route**. Use separate segments for branches or gaps. For regions choose a catalog area or paste/upload a Polygon or MultiPolygon, optionally wrapped in a Feature. Pick a named overlay color and apply it. Structural validation checks coordinate ranges, closure and nonzero area. It cannot verify historical accuracy, infer swapped axes in range or guarantee valid topology.
5. Select an authored object on the map or use the Places, Routes or Regions icon in the drawer. Use the trash icon in the heading to remove the selection. Removing a place referenced by routes prompts before removing those routes. Undo keeps the last 40 draft changes in memory. Pan, zoom or rotate and click the camera icon to replace scene framing. Rename the scene directly between the arrows at the top. Open the scene count for **New scene**, ordering, duplication and deletion. Chapter headings group scenes by name in the picker. Preview uses the same map layers as the reader.
6. Use either edge tab to collapse or reopen that drawer. On desktop, drag the inside edge or focus the separator and use the arrow keys. On phones, Bible and the active editing sheet share space. The top-left arrow returns to the atlas.

## Local files and limits

- The browser keeps one recovery draft in local storage, subject to browser permissions and quota. Saving includes committed scene content. Apply pending route and region edits before switching tools. A new draft replaces the recovery slot. Keep files for other stories.
- **Save** uses a browser file handle and reuses it within the editor session. The modification time is checked before a repeat write. Reopen the file after a reload to reconnect it. Without a save picker, **Save** requests a JSON download each time. The browser cannot confirm that a download finished. **Unsaved** appears beside Save when there are changes.
- Version 1 JSON has an 8 MB limit. The Zod schema in `app/lib/studio/story.ts` covers the story and shared map contract. `app/lib/atlas/stories/` holds the curated catalog. Imported catalog files keep existing nearby landmarks, river overlays, geographic caveats and source URLs. The editor currently creates places, routes and regions. Additional contextual markers and named river overlays remain catalog-authored.
- No account, publishing endpoint or database is involved. Editing an already loaded draft works locally. Starting the app, fetching uncached passages, opening external images and loading basemap tiles can need connectivity. No service worker or offline map package is included.

## Original design and future acceptance targets

The original brief below records earlier ideas. The editor guide above supersedes the template, export and navigation proposals.

## Start a story

The hamburger opens a choice between Stories and Studio. Stories keeps the existing built-in catalog. Studio retains the THE STORY wordmark with a smaller, distinct italic Studio and updates the page title to “THE STORY Studio”. Start a new local story, open a file, or copy a built-in story into an editable draft. Keep the built-in stories in a version-controlled directory, separate from local edits. Preserve current stories, stable IDs, Scripture links and map details across migration.

Give a story a title and tags. Start with one scene. Each scene has a name, optional shorter tab label (fall back to the name), ordered Scripture references, Markdown text and a shared AtlasMapScene. Allow a short story tab label where a story appears in a tab too. Support links, emphasis and lists with safe URLs and no raw HTML. Weave historical notes, route qualifications and linked citations into the text. Remove the separate Sources & map notes section only after migrating existing content without losing credit or uncertainty. Keep Scripture distinct and resolve references from the publisher editions. Coordinate review and sourcing with #19.

## Keep the map open

Show only the current scene. Use previous, scene picker with position/count, next and new scene. Keep rename, reorder, duplicate and delete in the picker. Avoid a permanent scene rail or bottom editing toolbar. Group scenes into chapters when needed. Preview the current scene or play through the story with the existing renderer.

- A compact Add button unfolds a restrained menu on hover, click, touch or keyboard. Offer Place, Route and Region. Support Escape, focus return and reduced motion.
- Place picks a dataset location. Route connects ordered stops with adjustable waypoints, branches and intentional gaps. Preserve proposed locations and illustrative route caveats.
- Region accepts a label, an area from the catalog or pasted/imported GeoJSON Polygon or MultiPolygon, and one of eight complementary swatches (ochre, clay, rose, plum, slate, teal, sage, olive). Name colors accessibly. Validate longitude/latitude order, bounds, closed rings and geometry before preview. Store custom geometry in the draft.
- Select any authored place, route or region directly on the map to edit or remove it. Provide a keyboard-accessible object list, undo and clear feedback when removing a referenced stop.
- Position the map, then capture camera framing, zoom, bearing and pitch. Allow recapture and preview desktop and mobile framing. The base palette is independent of scene data.

## Read and write together

Reuse the Scripture reader with a passage selector. Keep the Bible and scene notes open together while interacting with the map in one browser tab. Highlight a passage to attach a reference, select a place mentioned there, confirm the match on the map and continue typing without losing reading position, selection or draft. Let either drawer collapse independently. Support drag resizing with bounded widths and keyboard resizing. On phones use collapsible sheets with quick switching that preserves both contexts and leaves controls reachable.

## Save on this computer

No database or account dependency. Use versioned, validated JSON. Save lets an author pick a local file where supported, then updates that file on subsequent saves with permission. Track unsaved changes, surface save errors and avoid overwriting external changes silently. Consider optional autosave to the linked file. Always offer Export and Open JSON as the portable fallback. Preserve a local recovery draft and distinguish that from a confirmed file save. Keep drafts private and publishing separate. Treat offline editing of saved content and availability of remote maps or images separately. Plan cached resources before promising fully disconnected maps.

## First end-to-end check

Rebuild Jesus’s Birth and Flight to Egypt through the editor. Save, reopen, edit and export it. Compare the preview with the original including shared route segments, references, caveats, regions and camera. Check single-scene simplicity, multi-scene navigation, inaccessible files, invalid imports, keyboard use and mobile layouts. Initial authoring can be tested internally before opening local creation more broadly. Cloud sharing and publishing remain separate (#13 and #14).
