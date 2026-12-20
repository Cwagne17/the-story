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
