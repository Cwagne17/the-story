import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { STORIES } from "../../app/lib/atlas/stories";
import { selectedReferences, withoutReference } from "../../app/lib/scripture/selection";
import { bibleBooks, formatReference, parseReference } from "../../app/lib/scripture/references";
import { createScriptureProvider, sliceChapter, type Chapter, type Translation } from "../../app/lib/scripture/provider";

const metadata = JSON.parse(readFileSync("public/scripture/translations.json", "utf8")) as Translation[];
const chapter = (edition: string, book: string, number: number) =>
  JSON.parse(readFileSync(`public/scripture/${edition}/${book}/${number}.json`, "utf8")) as Chapter;

test("every scene has map notes, sources, and Scripture available in both editions", () => {
  for (const story of STORIES) {
    for (const scene of story.scenes) {
      const context = `${story.id}/${scene.id}`;
      assert.ok(scene.mapNote.trim(), context);
      assert.ok(scene.sources.length, context);
      for (const source of scene.sources) {
        assert.ok(source.title.trim(), context);
        assert.equal(new URL(source.url).protocol, "https:", context);
      }
      for (const input of [scene.passage, ...(scene.relatedPassages ?? [])]) {
        const reference = parseReference(input);
        assert.ok(reference, input);
        for (const edition of metadata) {
          for (let number: number = reference.start.chapter; number <= reference.end.chapter; number++) {
            const asset = chapter(edition.id, reference.book.id, number);
            assert.equal(asset.number, number, `${edition.id}: ${input}`);
            assert.ok(sliceChapter(asset, reference, false).complete, `${edition.id}: ${input}`);
          }
        }
      }
    }
  }
});

test("the parser handles atlas OSIS, numbered books, ranges, chapters, and invalid input", () => {
  for (const [input, display] of [
    ["Josh.10.1", "Joshua 10:1"], ["2 Kgs 5:1-6", "2 Kings 5:1–6"], ["1Cor.13.4", "1 Corinthians 13:4"],
    ["I Samuel 17", "1 Samuel 17"], ["Jn 3:16", "John 3:16"], ["Acts 13:1–14:28", "Acts 13:1–14:28"],
    ["Genesis 1-3", "Genesis 1–3"],
  ]) {
    const parsed = parseReference(input);
    assert.ok(parsed, input);
    assert.equal(formatReference(parsed), display);
  }
  for (const invalid of ["", "Atlantis 1:1", "Genesis 0:1", "John 1:0", "John 3:5-2", "Acts 13:1-12:3"]) {
    assert.equal(parseReference(invalid), null, invalid);
  }
});

test("every Scripture identifier in the atlas detail data is recognized", () => {
  const directory = "public/data/place-details";
  const references = new Set<string>();
  for (const file of readdirSync(directory)) {
    const details = JSON.parse(readFileSync(`${directory}/${file}`, "utf8")) as Record<string, { verses: { osis: string }[] }>;
    for (const detail of Object.values(details)) for (const { osis } of detail.verses) references.add(osis);
  }
  assert.ok(references.size > 0);
  for (const reference of references) assert.ok(parseReference(reference), reference);
});

test("both checked-in editions have 66 books with 1,189 valid, uniquely numbered chapters", () => {
  assert.deepEqual(metadata.map(({ id }) => id), ["bsb", "web"]);
  for (const edition of metadata) {
    assert.match(edition.sha256, /^[a-f0-9]{64}$/);
    assert.match(edition.attribution, /public domain/i);
    assert.deepEqual(Object.keys(edition.chapters), bibleBooks.map(({ id }) => id));
    assert.equal(Object.values(edition.chapters).reduce((sum, count) => sum + count, 0), 1189);
    for (const [book, count] of Object.entries(edition.chapters)) {
      for (let number = 1; number <= count; number++) {
        const asset = chapter(edition.id, book, number);
        assert.equal(asset.book, book);
        assert.equal(asset.number, number);
        const markers = asset.blocks.flatMap((block) => block.segments.filter((segment) => segment.start));
        assert.ok(markers.length, `${edition.id}/${book}/${number}`);
        let last = 0;
        for (const { verse } of markers) {
          assert.match(verse ?? "", /^[1-9]\d*(?:-[1-9]\d*)?$/);
          const [first, end = first] = verse!.split("-").map(Number);
          assert.ok(first > last && end >= first);
          last = end;
        }
      }
    }
  }
});

test("publisher poetry and notes are retained, and WEB and BSB can differ on verse numbers", () => {
  for (const edition of metadata) {
    const psalm = chapter(edition.id, "psa", 1);
    assert.ok(psalm.blocks.some(({ style }) => style === "q2"));
    const genesis = chapter(edition.id, "gen", 1);
    assert.match(JSON.stringify(genesis), /"kind":"note"/);
  }
  const reference = parseReference("Acts 8:37")!;
  assert.equal(sliceChapter(chapter("bsb", "act", 8), reference, false).complete, false);
  assert.equal(sliceChapter(chapter("web", "act", 8), reference, false).complete, true);
  const highlighted = sliceChapter(chapter("web", "act", 8), reference, true).blocks
    .flatMap(({ segments }) => segments).filter(({ highlighted: active }) => active);
  assert.ok(highlighted.length > 0 && highlighted.every(({ verse }) => verse === "37"));
});

test("the provider loads only requested chapters, shares requests, retries failures, and enforces book bounds", async () => {
  const requests: string[] = [];
  let fail = true;
  const provider = createScriptureProvider("https://assets.test/text/", async (input) => {
    const path = String(input).replace("https://assets.test/text/", "");
    requests.push(path);
    if (path === "bsb/gen/2.json" && fail) return new Response(null, { status: 503 });
    return new Response(readFileSync(`public/scripture/${path}`, "utf8"));
  });
  const single = parseReference("Genesis 1:1")!;
  await Promise.all([provider.passage("bsb", single), provider.passage("bsb", single)]);
  assert.deepEqual(requests, ["translations.json", "bsb/gen/1.json"]);
  const range = parseReference("Genesis 1:31–2:3")!;
  await assert.rejects(provider.passage("bsb", range));
  fail = false;
  const passage = await provider.passage("bsb", range);
  assert.deepEqual(passage.chapters.map(({ number }) => number), [1, 2]);
  assert.equal(requests.filter((path) => path === "bsb/gen/2.json").length, 2);
  await assert.rejects(provider.passage("web", parseReference("Genesis 51")!), RangeError);
  assert.ok(!requests.includes("web/gen/51.json"));
});

test("Studio selection groups adjacent verses without adding gaps or crossing chapters", () => {
  assert.deepEqual(selectedReferences("Luke", ["3:1","2:7-8","2:1","2:3","2:2","2:8","2:10"]), [
    "Luke 2:1–3", "Luke 2:7–8", "Luke 2:10", "Luke 3:1"
  ]);
});

test("removing a reference clears only overlapping verse highlights", () => {
  const id = parseReference("Luke 2:1")!.book.id;
  const keep = { [`bsb/${id}/2:4`]: "Gold", "bsb/other/2:1": "Rose" };
  assert.deepEqual(withoutReference({
    ...keep, [`bsb/${id}/2:1`]: "Sky", [`web/${id}/2:2-3`]: "Gold",
  }, "Luke 2:1–2"), keep);
});
