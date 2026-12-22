<div align="center">
  <img src="public/logo-transparent.png" width="112" height="112" alt="The Story compass and cross">

  <h1>The Story</h1>

  <p><strong>Explore the world of Scripture.</strong></p>
  <p>66 books. Thousands of years. One unfolding story.</p>
  <p><a href="https://thestory.chriswagner.dev"><strong>Explore The Story →</strong></a></p>
</div>

[![The Story atlas landing screen, showing the eastern Mediterranean and the lands of Scripture](docs/images/home-page.png)](https://thestory.chriswagner.dev)

## Read with a sense of place

The Story is an interactive biblical geography and study platform. Find a place on the map, see how it relates to neighboring places, and read the passages that mention it. [Compare three terrain treatments](docs/TERRAIN.md), including the default hand-colored atlas with elevation shading. [Compare ocean depth contrast and vegetation detail](docs/TERRAIN.md#water-and-the-nile-delta) at the Nile Delta. The terrain can help you picture the distances people traveled and the regions that shaped their lives.

The project’s mission is to make the geography and historical context of Scripture accessible to anyone studying the Bible.

## Explore the atlas

- **Find places and regions.** Search by name and see how settlements and landscapes relate to one another.
- **Follow a story.** Open Stories & timeline to explore five curated stories. Start **Jesus’s Birth** at Luke 2:1–21, then compare Luke’s account with Matthew 2. Each scene links to Scripture, sources, and notes on how its geography is mapped.
- **Follow a reference into Scripture.** Read passages in the Berean Standard Bible or World English Bible, open a full chapter, and return to the place you were exploring.
- **Examine the evidence.** Location details include coordinates, identification qualifications, imagery where available, and source credits.
- **Use the atlas on desktop or mobile.** The map stays central, with responsive search, a desktop reading drawer, and mobile sheets.

Use the map scale to compare distances in miles and kilometers as you zoom. Dashed routes connect places schematically.

## Where The Story is headed

The [product roadmap](docs/ROADMAP.md) outlines curated interactive stories, a visual Story Studio, historical timelines and changing boundaries, Scripture-driven exploration, richer context, and additional translations. The [changelog](CHANGELOG.md) records what has been implemented.

## Sources and acknowledgments

The [story source review](docs/STORY_SOURCES.md) documents how the catalog distinguishes Scripture accounts, historical context, and proposed locations.

Biblical geography comes from [OpenBible.info](https://www.openbible.info/geo/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Map data and terrain are provided by [OpenFreeMap](https://openfreemap.org/), [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Natural Earth](https://www.naturalearthdata.com/), [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), and [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) (Landsat WELD). Location photos carry their credits in the atlas. The [Scripture documentation](docs/SCRIPTURE.md) lists translation editions, publisher sources, and redistribution terms.

## Library

Choose **Library** in the main menu. **Featured** opens the file-based collection without an account. On a [configured site](docs/LIBRARY.md), sign in with Google, Apple or email and password, then use **Save to My Stories** in Studio to sync a private story between devices.

For [local accounts and file storage](docs/LIBRARY.md#local-development-with-real-storage), start Docker and run `npm run dev:library`. Open [the local app](http://127.0.0.1:8732/) and sign in as Alice or Ben. Run `npm run test:library` in a second terminal to exercise the stack.

## Story Studio

Choose the [local Studio editor](docs/STORY_STUDIO.md) from the atlas menu to write scenes alongside Scripture, capture the map, preview a journey and save a local JSON file. Use the edge tabs to open Scripture and Scene details. Select verses to highlight them or attach their references. Rename the story and current scene directly in the top bar. Add custom places by tapping the map, choose pin colors and style routes with solid or dotted lines. Local files stay on your device unless you choose to upload a copy.

## Support the project

The Story is independently developed to make biblical study more accessible. If you find it useful, you can share it or support the developer.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Christopher%20Wagner-0077B5?logo=linkedin)](https://www.linkedin.com/in/cwagnerdevops)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-Support-FFDD00?logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/cwagne17)

## Develop and contribute

See the [development guide](docs/DEVELOPMENT.md) for local setup, tests, and contributions, or the [deployment guide](docs/DEPLOYMENT.md) for the static AWS deployment. Bugs and feature requests are welcome in [GitHub Issues](https://github.com/Cwagne17/the-story/issues).
