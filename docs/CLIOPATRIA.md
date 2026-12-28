# Historical regions

Open **Timeline** in the atlas menu. Drag the marker along the scale, use the arrow keys for single years, or select the displayed date to enter a year in the current era. The timeline starts at 700 BCE as an exploration example. Move directly between 1 BCE and 1 CE. The atlas shows all recorded polities for the selected year and hides place search until you leave the timeline. Scrubbing preserves the camera. Close with × or Escape.

## Evidence and limits

The primary source for dated political geography is [Cliopatria from the Seshat Global History Databank](https://github.com/Seshat-Global-History-Databank/cliopatria), distributed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). See the [dataset paper](https://doi.org/10.1038/s41597-025-04516-9) for methodology. The input in `data/cliopatria/cliopatria.geojson.zip` matches upstream Git blob `9957104d328475236a292584349d7170aba016d4` and has SHA-256 `20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003`.

The atlas uses 12,869 POLITY records with 1,594 distinct names from 3400 BCE through 2024 CE. It excludes RELATION features. Names, dates and boundaries represent one reconstruction. Sampling intervals vary. Borders may overlap, and absent coverage cannot establish absence of a polity. Each year uses the exact supplied Polygon or MultiPolygon for the inclusive FromYear–ToYear interval. No interpolation, nearest-year fallback or inferred succession is applied. Colors and label positions are atlas presentation choices. Existing undated OpenBible areas and custom geometry remain available for nonpolitical or explicitly authored regions.

## Static data flow

Run `npm run data:history` to regenerate the historical assets alone. The development server, production build and `npm run data:build` also run this Python 3 standard-library converter. It selects the needed fields, derives label points from interior spans, and partitions records into 67 date ranges under `public/data/cliopatria/`. Longer records are repeated across file boundaries. The index lists inclusive start years. These ignored assets are generated for static deployment.

The reader and Studio share `usePolities` and the map scene layers. The hook requests the index on demand, aborts obsolete requests and filters one range locally. Studio v1 stores an optional signed integer `year` per scene. On import, an older story-level year fills only scenes without a date. Negative years mean BCE. A saved region's `polity` is the exact source name, which also supplies the label for new selections. The matching shape and current label position are resolved for the working map and preview. Missing shapes suppress both fill and label while preserving the draft reference. Updating the input can change a saved story's resolved boundaries. Review names, ranges and coverage before replacing the archive.
