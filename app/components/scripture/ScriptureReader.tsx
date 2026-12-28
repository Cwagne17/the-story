import { Button } from "../ui/Button";
import { ChapterNavigation } from "./ChapterNavigation";
import { ScriptureText } from "./ScriptureText";
import { TranslationPicker } from "./TranslationPicker";
import { useEffect, useRef, useState } from "react";
import { formatReference, parseReference } from "../../lib/scripture/references";
import {
  isTranslationId,
  scriptureProvider,
  sliceChapter,
  type Passage,
  type TranslationId,
} from "../../lib/scripture/provider";
import { selectedReferences } from "../../lib/scripture/selection";
import { VerseActions } from "./VerseActions";
import { ChapterPicker } from "./ChapterPicker";
import { ResponsiveSheet } from "../atlas/ResponsiveSheet";

const preferenceKey = "the-story-scripture-translation";
type LoadResult = { key: string; data: Passage } | { key: string; error: string };

function preferredTranslation(): TranslationId {
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    return isTranslationId(saved) ? saved : "bsb";
  } catch {
    return "bsb";
  }
}

export function ScriptureReader({
  value,
  mobile,
  fromPlace,
  onClose,
  onAttach,
  highlights,
  onHighlight,
  onRead,
  compactBooks = false,
}: {
  onRead?: (value: string) => void;
  compactBooks?: boolean;
  highlights?: Record<string, string>;
  onHighlight?: (keys: string[], color?: string) => void;
  onAttach?: (references: string[]) => void;
  value: string;
  mobile: boolean;
  fromPlace: boolean;
  onClose: () => void;
}) {
  const [selection, setSelection] = useState<string[]>([]);
  useEffect(() => {
    if (!selection.length || !onAttach) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        setSelection([]);
      }
    }
    document.addEventListener("keydown", cancel);
    return () => document.removeEventListener("keydown", cancel);
  }, [selection, onAttach]);
  function toggle(address: string) {
    setSelection((prev) => (prev.includes(address) ? prev.filter((item) => item !== address) : [...prev, address]));
  }
  const [original] = useState(() => parseReference(value));
  const [translation, setTranslation] = useState(preferredTranslation);
  const [chapterNumber, setChapterNumber] = useState<number | null>(null);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const row=useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const key = `${translation}/${chapterNumber ?? "selected"}/${retry}`;

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    row.current?.closest(".drawer-body")?.scrollTo({top:0});
  }, []);
  useEffect(() => {
    if (!original) return;
    let current = true;
    const address = chapterNumber ? { chapter: chapterNumber } : null;
    const reference = address ? { book: original.book, start: address, end: address } : original;
    void scriptureProvider.passage(translation, reference).then((data) => {
      if (current) setResult({ key, data });
    }).catch((error: unknown) => {
      if (current) setResult({ key, error: error instanceof RangeError ? error.message : "The Scripture text could not be loaded." });
    });
    return () => { current = false; };
  }, [chapterNumber, key, original, translation]);

  const current = result?.key === key ? result : null;
  const passage = current && "data" in current ? current.data : null;
  const chapter = chapterNumber ?? original?.start.chapter ?? 0;
  const count = original && result && "data" in result ? result.data.translation.chapters[original.book.id] : 0;
  const hasPassageSelection = original && (original.start.verse !== undefined || original.end.verse !== undefined
    || original.start.chapter !== original.end.chapter);
  const label = original
    ? chapterNumber ? `${original.book.name} ${chapterNumber}` : formatReference(original)
    : value;
  const reading = passage && original ? passage.chapters.map((item) => ({
    ...item, ...sliceChapter(item, original, chapterNumber !== null),
  })) : [];

  function navigate(next: number | null) {
    setSelection([]);
    setChapterNumber(next);
    row.current?.closest(".drawer-body")?.scrollTo({ top: 0 });
    title.current?.closest(".place-drawer")?.querySelector(".responsive-sheet__body")?.scrollTo({ top: 0 });
    if (!mobile) title.current?.closest(".place-drawer")?.scrollTo({ top: 0 });
  }

  const references = selectedReferences(original?.book.name ?? "", selection);
  function highlightKey(address: string) {
    return translation + "/" + original?.book.id + "/" + address;
  }
  return (
    <ResponsiveSheet
      className="place-drawer scripture-reader"
      mobile={mobile}
      labelId="scripture-heading"
      subject="Scripture"
      initialStop="full"
      closeLabel="Close Scripture reader"
      onClose={onClose}
      header={
        <>
          {!onRead && !onAttach && (
            <Button variant="back" onClick={onClose} type="button">
              <span aria-hidden="true">← </span>
              {fromPlace ? "Back to place details" : "Back to story"}
            </Button>
          )}
          <div className="scripture-title-row" ref={row}>
            {onRead ? (
              <ChapterPicker
                label={label}
                edition={translation}
                compact={compactBooks}
                read={(value) => {
                  navigate(null);
                  onRead(value);
                }}
              />
            ) : (
              <h2 ref={title} tabIndex={-1} id="scripture-heading">
                {label}
              </h2>
            )}
            <TranslationPicker
              value={translation}
              onChange={(next) => {
                setSelection([]);
                setTranslation(next);
                try {
                  window.localStorage.setItem(preferenceKey, next);
                } catch {
                  /* Storage can be disabled. */
                }
              }}
            />
          </div>
        </>
      }
    >
      <div className="scripture-toolbar">
        {original && (
          <ChapterNavigation chapter={chapter} count={count} compact={!!onRead}
            hasPassageSelection={!!hasPassageSelection} fullChapter={chapterNumber !== null} navigate={navigate} />
        )}
      </div>
      {!original ? (
        <p role="status">This Scripture reference could not be recognized.</p>
      ) : !current ? (
        <p role="status">Loading {translation.toUpperCase()} Scripture…</p>
      ) : "error" in current ? (
        <p role="status">
          {current.error}{" "}
          <Button onClick={() => setRetry(retry + 1)}>
            Try again
          </Button>
        </p>
      ) : (
        <>
          {reading.some((item) => !item.complete) && (
            <p className="scripture-notice" role="status">
              Some requested verse numbers are unavailable in {translation.toUpperCase()}. The text uses this edition’s
              numbering.
            </p>
          )}
          {original.book.id === "psa" && (
            <p className="scripture-notice">Psalm headings can affect verse numbering across editions.</p>
          )}
          {onAttach && selection.length > 0 && (
            <VerseActions
              activeColors={selection.map((address) => highlights?.[highlightKey(address)])}
              references={references}
              translation={translation}
              close={() => setSelection([])}
              highlight={(color) => onHighlight?.(selection.map(highlightKey), color)}
              attach={() => {
                onAttach(references);
                setSelection([]);
              }}
            />
          )}
          <ScriptureText key={key} reading={reading} book={original.book.name}
            hoverNotes={!!onRead} selection={selection} toggle={onAttach ? toggle : undefined}
            highlight={address => highlights?.[highlightKey(address)]} />
          <details className="scripture-attribution" key={translation}>
            <summary>About this translation</summary>
            <div>
              <p>{current.data.translation.edition}</p>
              <p>{current.data.translation.attribution}</p>
              <a href={current.data.translation.license} target="_blank" rel="noreferrer">About this edition</a>
              <a href={translation === "bsb" ? "https://berean.bible/" : "https://ebible.org/engwebp/"} target="_blank" rel="noreferrer">Read on the publisher’s site</a>
            </div>
          </details>
        </>
      )}
    </ResponsiveSheet>
  );
}
