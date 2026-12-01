# Scripture data

The Story serves two public-domain translations. It keeps the supplied English Scripture text separate from atlas metadata and story commentary.

| App label | Edition | Publisher distribution |
| --- | --- | --- |
| BSB | Berean Standard Bible, third printing. The pinned USX archive is dated March 8, 2026. | [Publisher downloads](https://berean.bible/downloads.htm) · [Public-domain dedication and attribution](https://berean.bible/terms.htm) |
| WEB | World English Bible American Protestant edition, WEBP / `engwebp`, 2020 stable text. The pinned USFX archive was built November 24, 2026. | [Official WEB editions](https://worldenglish.bible/) · [eBible.org distribution and terms](https://ebible.org/find/details.php?id=engwebp) |

WEBP uses American spelling and renders the divine name as **LORD**, or as **GOD** where it follows “Lord”. Publisher footnotes describe the rendering. The Classic American WEB edition uses “Yahweh”. WEBP omits the Deuterocanon. The USFX archive also carries ancillary and additional books, and the conversion explicitly selects the project's 66-book Protestant canon.

The Berean Bible text was dedicated to the public domain under CC0. The publisher appreciates attribution to Bible Hub, Discovery Bible, OpenBible.com, and the Berean Bible Translation Committee. The World English Bible text is public domain. “World English Bible” is a trademark of eBible.org and identifies the unchanged translation.

The reader shows edition and publisher details in a collapsed **About this translation** section. Whole-chapter references open directly in chapter view. Verse references can switch between the selected passage and full chapters.

## Conversion and verification

```bash
npm run scripture:import
```

The Python 3 converter uses the publisher USX and eBible USFX ZIP files and checks their SHA-256 hashes before parsing. For reproducible conversion with archived inputs:

```bash
python3 scripts/import-scripture.py --bsb-zip /path/to/bsb_usx.zip --web-zip /path/to/engwebp_usfx.zip
```

The source URLs and exact input hashes are recorded in the converter and the generated `public/scripture/translations.json`. If an upstream archive changes, review the edition, licensing, and generated text differences before updating its pin. Both editions must produce the 66 canonical book identifiers and 1,189 numbered chapters. The converter checks chapter order, verse-marker counts, and duplicate or overlapping verse labels. It retains publisher verse numbers, combined verses, gaps, paragraphs, poetry, notes, cross-references, and embedded textual variants.

The initial import was checked against the publisher verse text with layout whitespace ignored. It preserves 31,086 verse labels and 4,854 notes for BSB, and 31,103 verse labels and 1,571 notes or cross-references for WEB.

Chapter text and display markup are separate in the chapter JSON. The reader preserves paragraph and poetry breaks, while XML layout whitespace is subject to HTML whitespace rendering. Book front matter, print typography and pagination, and Strong's word-number links are outside the reader. Some upstream markup retains its source labels in the JSON without reproducing every publisher print style. Chapter selection uses each edition’s published numbering. A missing number is identified in the reader, and no alternate translation is substituted. BSB Psalm superscriptions can count as numbered verses even where WEB leaves them unnumbered, so identical numeric references can refer to different lines. The reader flags the numbering difference in Psalms and keeps the chosen numeric reference when switching.

## Storage and hosting

`public/scripture/<translation>/<canonical-book>/<chapter>.json` is committed and copied by the static export. Ordinary builds perform no third-party Scripture downloads. The client fetches the small edition index and requested chapter files on demand, reuses in-flight or successful requests, and lets the browser cache HTTP responses. Translation preference uses localStorage. The Bible text is stored in static files.

`NEXT_PUBLIC_SCRIPTURE_ASSET_BASE` can point the provider to another compatible asset origin. The reader depends on the provider interface, so an authorized API-backed translation can use a separate provider later.

For this milestone the datasets travel with the site to the existing S3 bucket and CloudFront distribution. RustFS is deferred until dynamic storage is required for uploads, publication, or independently managed datasets.
