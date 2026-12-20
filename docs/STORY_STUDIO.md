# The Story Studio · authoring brief

Proposed behavior for [#5](https://github.com/Cwagne17/the-story/issues/5). The first shared PR with [#23](https://github.com/Cwagne17/the-story/issues/23) explores terrain and records this design. The editor remains future work.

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
