# Atlas terrain comparison

Run the atlas and open [comparison mode](http://localhost:3000/?terrain=B). Choose Explore the map, then switch between A, B and C without changing the camera. The URL keeps the selected treatment. Without the parameter the atlas uses B and hides the comparison control.

| Treatment | Regional view · Chromium | Close view · iPhone 13 WebKit emulation |
| --- | --- | --- |
| A · Subtle parchment | ![Muted brown relief](images/terrain/terrain-desktopA.jpg) | ![A in the Levant](images/terrain/terrain-mobileA.jpg) |
| B · Hand-colored atlas | ![Olive valleys and warm desert](images/terrain/terrain-desktopB.jpg) | ![B in the Levant](images/terrain/terrain-mobileB.jpg) |
| C · Rich relief | ![Stronger color and shadow](images/terrain/terrain-desktopC.jpg) | ![C in the Levant](images/terrain/terrain-mobileC.jpg) |

## Rendering and limits

The canonical B style lives in public/maps/ancient-atlas.json. The atlas map hook applies paint changes from mapStyle.ts. The story scene contract, camera, overlays and place hit targets stay independent of the comparison. The green river wash is a cartographic accent. Present-day land cover and relief do not establish ancient vegetation, settlement or river courses.

[Natural Earth](https://www.naturalearthdata.com/) provides the base relief through [OpenFreeMap](https://openfreemap.org/). Land cover and waterways come from [OpenMapTiles](https://openmaptiles.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Biblical places come from [OpenBible.info](https://www.openbible.info/geo/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

From zoom 4, MapLibre adds hillshading from [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) using Terrarium elevation PNGs through source zoom 11. See the [elevation source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The shading is drawn below water and story layers. This adds external requests for visible elevation tiles. If unavailable, the base map still renders. No offline tile cache is included.

## Water and the Nile Delta

Open [water comparison](http://localhost:3000/?water=A) and choose Explore the map. The water selector keeps terrain B and preserves the camera. If both parameters are present, water takes precedence. All three options use Ocean depths. Only the deep-water shading opacity changes, down from 94%. A is the default.

| Treatment | Nile Delta · desktop | WebKit · iPhone 13 emulation |
| --- | --- | --- |
| A · Soft (32%) | ![Soft offshore shading](images/terrain/water-desktopA.jpg) | ![Soft shading on mobile](images/terrain/water-mobileA.jpg) |
| B · Balanced (56%) | ![Depth shading off Egypt](images/terrain/water-desktopB.jpg) | ![Ocean depths on mobile](images/terrain/water-mobileB.jpg) |
| C · Defined (78%) | ![Defined offshore shading](images/terrain/water-desktopC.jpg) | ![Defined shading on mobile](images/terrain/water-mobileC.jpg) |

The ink patterns in app/lib/atlas/water.ts repeat seamlessly inside mapped water polygons. Each option uses the existing elevation tiles to darken deep offshore water from zoom 4. The ramp fades out above −500 m to avoid coloring low-lying inland areas. It does not measure shallow water or lake depth. Without elevation data the ink and base water fill remain.

Compare [the previous delta](images/terrain/water-desktopbefore.jpg) with [the updated close view](images/terrain/delta.jpg). From zoom 7 the atlas blends a muted vegetation index from [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/), Landsat WELD Global Annual NDVI, tile date 2000-12-01. These additional remote tiles provide modern texture, including traces of agriculture and settlements. They do not show historical field boundaries. The base map remains available if the imagery fails. Map and place credits above apply to these captures.
