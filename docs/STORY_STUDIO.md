# The Story Studio

Choose **Studio** from the hamburger menu or the mobile **Stories** menu. The deployment workflow enables the editor with `NEXT_PUBLIC_STORY_STUDIO=1`. Local development includes it automatically. Local stories stay on your device until you choose **Save to My Stories**. Saving a draft does not publish it. After leaving the title screen, you can also open Studio from the [0.3.0 introduction](../public/studio-preview.jpg). Opening or dismissing the card hides it for this tab’s session when session storage is available.

![Studio with Luke 2 and the birth study in separate drawers](images/studio.jpg)

[Selecting verses](images/studio-verses.jpg) · [Mobile selection](images/studio-verses-mobile.jpg) · [Mobile scene preview](images/studio-mobile.jpg) · [Mobile chapter picker](images/studio-chapters-mobile.jpg) · [Region editing](images/studio-region.jpg)

The desktop capture shows the Berean Standard Bible. See the [Scripture editions](SCRIPTURE.md), [map credits](TERRAIN.md) and [scene sources](STORY_SOURCES.md).

## Studio feedback and pickup notes

The first editor shipped in [PR #24](https://github.com/Cwagne17/the-story/pull/24), linked to #5 and #23. Keep terrain B and water contrast A. The compact toolbar and sliding drawers from commit `0d78fa8d` were well received.

- Open directly into a wider right drawer. Keep both drawers resizable, with only a book or panel icon on each edge tab. Remove the arrows.
- Separate the wordmark from the actions with a vertical rule. Use icons without captions, keeping accessible names, tooltips and the Unsaved indicator.
- Make the story title editable directly in the toolbar like the centered scene title. Remove Story details, tags and the story short-name form. Preserve imported metadata on save. Keep New story and Open JSON accessible.
- Float two small circular controls on the map, camera on the left and plus on the right. Keep them reachable when the drawer closes.
- Remove the Objects tab. Selecting a place, route or region on the map should reveal a trash icon. Provide compact category icons for keyboard access and overlapping objects.

To resume, run `npm run dev` and choose Studio. Check the default drawer width with Scripture open, the order and position of the map controls, direct renaming and JSON round trips, then select and remove each object type. Check Chromium at 1440×900 and mobile WebKit at 390×844. The [public editor follow-up](https://github.com/Cwagne17/the-story/issues/25) supersedes the original development-only rollout.

## Using the editor

1. Edit the story title directly on the right of the top bar. Its chevron offers **New story** and **Open JSON**. Built-in stories stay in the atlas.
2. The Scene details drawer opens at 540 pixels where space permits. The scene name is the full title. Tab name is an optional shorter label for the scene picker. Write Markdown in **Description**. Older files retain their chapter headings. Double-click either title in the top bar to select the full name. Add links as `[source](https://example.org)` and credit a linked image with `![credit](https://example.org/image.jpg)`. Preview asks before loading external images. Raw HTML is disabled.
3. Open the left **Bible** tab (460 pixels on larger screens). Open the current reference to change books. The search starts with that reference selected. Clear it to hide results or type a book name to see chapters. On mobile, tap a book to expand its numbers. Enter a complete reference to read a passage. The adjacent translation menu changes editions. The bottom arrows navigate within the book. Click or tap verses to toggle the dotted underline. Choose a highlight color or clear it, then use **Add reference**. Adjacent verses form a range. Gaps produce separate references. Open the reference pills in Scene details to read them or use × to remove one and clear its verse highlights. Hover or focus a raised note marker to read the publisher’s note.
4. Use **+** beside the camera to select a place, build a route or label a region. Selecting a search result adds a place immediately. Catalog names and positions are fixed. For a custom place, tap the map or enter a label and coordinates. Editing its coordinates moves connected route stops. Choose a pin color for either kind of place. Existing scene objects remain visible. Moving the working view leaves the saved camera unchanged until you capture it. The route editor accepts place searches, pins, empty-map waypoints and typed latitude, longitude pairs. Press Enter or **+** to append a valid pair. Choose a color and solid or dotted line, then choose **Add route** once. GeoJSON keeps its standard longitude, latitude order. Use separate segments for branches or gaps. For regions choose a catalog area or paste/upload a Polygon or MultiPolygon, optionally wrapped in a Feature. Preview a named overlay color and choose **Add region** once. Valid edits to an existing region apply immediately. Open **Regions** to choose a row by color, name and geometry. The GeoJSON column previews the shape type and first point. Studio fits the selected area to the visible map using the bounds of all its polygons. Catalog areas use the same static GeoJSON as the atlas and keep their shape IDs in saved files. Use the back arrow for the previous drawer view or the page icon for Scene details. Structural validation checks coordinate ranges, closure and nonzero area. It cannot verify historical accuracy, infer swapped axes in range or guarantee valid topology.
5. Select an authored object on the map or use the Places, Routes or Regions icon in the drawer. Each table shows the object color first. The trash icon above the editing fields removes the selection. Places show their coordinates. Routes show their endpoints and an optional editor-only label. Valid edits to existing places, routes and regions apply immediately. Removing a place referenced by routes prompts before removing those routes. Undo keeps the last 40 draft changes in memory. Pan, zoom or rotate and click the camera icon to replace scene framing. Rename the scene directly between the arrows at the top. Open the scene count for **New scene**, ordering, duplication and deletion. The frame icon in the top bar returns to the saved view. Hover over a toolbar icon or focus it with the keyboard to see its action. Preview uses the same map layers as the reader.
6. Use either edge tab to collapse or reopen that drawer. On desktop, drag the inside edge or focus the separator and use the arrow keys. On phones, Bible and the active editing sheet share space. The top-left arrow returns to the atlas.

## My Stories

When [accounts are configured](LIBRARY.md), sign in from the atlas menu. In Studio, open the story title menu and select **Save to My Stories**. The cloud copy syncs after two seconds without edits. The main Save button now syncs immediately. **Download JSON** keeps a local copy and **Save as a new story** creates an independent private copy. Rename a story by editing its title.

Open saved stories from **Library → My Stories**. Use Delete to permanently remove a private story. Filtering applies to loaded rows. Use Load more for additional pages. If the file changed elsewhere, sync pauses. Download your edits or save a new story before reopening. Cloud editing skips local recovery storage, so an earlier local snapshot may remain on this device. Signing out does not remove local drafts.

## Local files and limits

- The browser keeps one recovery draft in local storage, subject to browser permissions and quota. Saving includes committed scene content. Add new regions and routes before switching tools. Invalid geometry leaves the last valid area intact. A new draft replaces the recovery slot. Keep files for other stories.
- **Save** uses a browser file handle and reuses it within the editor session. The modification time is checked before a repeat write. Reopen the file after a reload to reconnect it. Without a save picker, **Save** requests a JSON download each time. The browser cannot confirm that a download finished. **Unsaved** appears beside Save when there are changes. After recovery, that space shows **Draft restored** for up to three seconds.
- Scene JSON optionally includes `routeLabels` in route order and `highlights` keyed by translation, book and verse. Optional map fields include `customPlaces`, `placeColors` keyed by place ID, and `routeStyles` in route order. Older drafts can omit these fields. The editor stores references and colors without copying Scripture text.
- Version 1 JSON has an 8 MB limit. The Zod schema in `app/lib/studio/story.ts` covers the story and shared map contract. `app/lib/atlas/stories/` holds the curated catalog. Imported catalog files keep existing nearby landmarks, river overlays, geographic caveats and source URLs. The editor currently creates places, routes and regions. Additional contextual markers and named river overlays remain catalog-authored.
- Local editing requires no account or database. Editing an already loaded draft works locally. Starting the app, fetching uncached passages, opening external images and loading basemap tiles can need connectivity. No service worker or offline map package is included.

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
