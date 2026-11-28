import books from "./books.json";

export const bibleBooks = books;
export type BibleBook = (typeof bibleBooks)[number];
export type VerseAddress = { chapter: number; verse?: number };
export type PassageReference = { book: BibleBook; start: VerseAddress; end: VerseAddress };

const normalize = (name: string) => name.toLowerCase().replace(/[.\s]/g, "");
const aliases = new Map(bibleBooks.flatMap((book) => [book.name, book.id, book.osis].map((name) => [normalize(name), book] as const)));
const commonAliases: Record<string, string> = {
  ge: "gen", gn: "gen", ex: "exo", dt: "deu", jdg: "jdg", psalms: "psa", pss: "psa",
  songofsongs: "sng", canticles: "sng", sos: "sng", mt: "mat", mk: "mrk", lk: "luk", jn: "jhn",
  jam: "jas", jude: "jud", revelationofjohn: "rev", apoc: "rev",
};
for (const [alias, id] of Object.entries(commonAliases)) {
  const book = bibleBooks.find((item) => item.id === id);
  if (book) aliases.set(alias, book);
}

function number(input: string | undefined) {
  const value = Number(input);
  return Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export function parseReference(input: string): PassageReference | null {
  const match = input.trim().match(/^(.+?)[ .]*([1-9]\d*)(?:[:.]([1-9]\d*))?(?:\s*[-–—]\s*([1-9]\d*)(?:[:.]([1-9]\d*))?)?$/u);
  if (!match) return null;
  const [, rawBook, firstChapter, firstVerse, rangeStart, rangeVerse] = match;
  const book = aliases.get(normalize(rawBook.replace(/^(iii|ii|i)\s+(?=[a-z])/i, (prefix) => String(prefix.trim().length))));
  const chapter = number(firstChapter);
  const verse = number(firstVerse);
  const range = number(rangeStart);
  const lastVerse = number(rangeVerse);
  if (!book || !chapter || (firstVerse && !verse) || (rangeStart && !range) || (rangeVerse && !lastVerse)) return null;
  const start = { chapter, verse };
  const end: VerseAddress = !range ? start : lastVerse ? { chapter: range, verse: lastVerse }
    : verse ? { chapter, verse: range } : { chapter: range };
  if (end.chapter < chapter || (end.chapter === chapter && end.verse !== undefined && end.verse < (verse ?? 1))) return null;
  return { book, start, end };
}

export function formatReference({ book, start, end }: PassageReference) {
  const address = `${book.name} ${start.chapter}${start.verse ? `:${start.verse}` : ""}`;
  if (start.chapter === end.chapter) {
    if (!end.verse || end.verse === start.verse) return address;
    return `${address}${start.verse ? "" : ":1"}–${end.verse}`;
  }
  return `${address}–${end.chapter}${end.verse ? `:${end.verse}` : ""}`;
}
