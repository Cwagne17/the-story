import type { PassageReference } from "./references";

export type TranslationId = "bsb" | "web";
export type Translation = {
  id: TranslationId;
  name: string;
  edition: string;
  attribution: string;
  license: string;
  source: string;
  sha256: string;
  chapters: Record<string, number>;
};
export type ScriptureInline = string | { kind: "span"; style: string; target?: string; parts: ScriptureInline[] }
  | { kind: "note"; style: string; caller: string; parts: ScriptureInline[] };
export type VerseSegment = { verse: string | null; start?: true; parts: ScriptureInline[] };
export type ScriptureBlock = { style: string; heading?: ScriptureInline[]; segments: VerseSegment[] };
export type Chapter = { book: string; number: number; blocks: ScriptureBlock[] };
export type Passage = { translation: Translation; chapters: Chapter[] };

export interface ScriptureProvider {
  translations(): Promise<Translation[]>;
  passage(id: TranslationId, reference: PassageReference): Promise<Passage>;
}

export function isTranslationId(value: string | null): value is TranslationId {
  return value === "bsb" || value === "web";
}

export function createScriptureProvider(baseUrl = "/scripture", request: typeof fetch = fetch): ScriptureProvider {
  const root = baseUrl.replace(/\/+$/, "");
  const cache = new Map<string, Promise<unknown>>();
  function cached<T>(path: string, decode: (data: unknown) => T) {
    const existing = cache.get(path);
    if (existing) return existing as Promise<T>;
    const pending = request(`${root}/${path}`).then(async (response) => {
      if (!response.ok) throw new Error("Scripture asset unavailable");
      return decode(await response.json());
    }).catch((error: unknown) => {
      cache.delete(path);
      throw error;
    });
    cache.set(path, pending);
    return pending;
  }
  const translations = () => cached("translations.json", (data) => {
    if (!Array.isArray(data)) throw new Error("Translation index unavailable");
    return data as Translation[];
  });

  return {
    translations,
    async passage(translationId, { book, start, end }) {
      const translation = (await translations()).find(({ id }) => id === translationId);
      const count = translation?.chapters[book.id] ?? 0;
      if (!translation || start.chapter < 1 || end.chapter < start.chapter || end.chapter > count) {
        throw new RangeError("This passage is unavailable in the selected edition.");
      }
      const chapters = await Promise.all(Array.from({ length: end.chapter - start.chapter + 1 }, (_, index) => {
        const number = start.chapter + index;
        return cached(`${translationId}/${book.id}/${number}.json`, (data) => {
          const chapter = data as Partial<Chapter> | null;
          if (!chapter || chapter.book !== book.id || chapter.number !== number || !Array.isArray(chapter.blocks)) {
            throw new Error("Invalid chapter asset");
          }
          return chapter as Chapter;
        });
      }));
      return { translation, chapters };
    },
  };
}

export const scriptureProvider = createScriptureProvider(process.env.NEXT_PUBLIC_SCRIPTURE_ASSET_BASE || "/scripture");

export function sliceChapter(chapter: Chapter, reference: PassageReference, wholeChapter: boolean) {
  const low = chapter.number === reference.start.chapter ? reference.start.verse : undefined;
  const high = chapter.number === reference.end.chapter ? reference.end.verse : undefined;
  const bounded = low !== undefined || high !== undefined;
  const coverage: [number, number][] = [];
  const blocks = chapter.blocks.flatMap((block) => {
    const segments = block.segments.flatMap((segment) => {
      if (!segment.verse) return wholeChapter || !bounded ? [{ ...segment, highlighted: false }] : [];
      const [first, last = first] = segment.verse.split("-").map(Number);
      const matches = last >= (low ?? 1) && first <= (high ?? Infinity);
      if (segment.start) coverage.push([first, last]);
      return wholeChapter || !bounded || matches ? [{ ...segment, highlighted: wholeChapter && bounded && matches }] : [];
    });
    return segments.length || wholeChapter || !bounded ? [{ ...block, segments }] : [];
  });
  const present = (verse: number) => coverage.some(([first, last]) => first <= verse && last >= verse);
  const complete = (low === undefined || present(low)) && (high === undefined || present(high))
    && (low === undefined || high === undefined || coverage.reduce((total, [first, last]) =>
      total + Math.max(0, Math.min(last, high) - Math.max(first, low) + 1), 0) === high - low + 1);
  return { blocks, complete };
}

export function plainScriptureText(parts: ScriptureInline[]): string {
  return parts.map((part) => typeof part === "string" ? part : part.kind === "span" ? plainScriptureText(part.parts) : "").join("");
}
