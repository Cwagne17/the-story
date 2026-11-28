import { bibleBooks } from "../scripture/references";
import type { ScriptureReference } from "./types";

const books = new Map(bibleBooks.map(({ osis, name }) => [osis, name]));

export function scriptureBook(reference: ScriptureReference) {
  return books.get(reference.osis.split(".")[0]) ?? reference.readable.replace(/\s+\d.*$/, "");
}

export function scriptureName(reference: ScriptureReference) {
  const [book, chapter, verse] = reference.osis.split(".");
  const name = books.get(book);
  return name && chapter && verse ? `${name} ${chapter}:${verse}` : reference.readable;
}
