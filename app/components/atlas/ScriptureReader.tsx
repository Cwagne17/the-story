"use client";

import { useEffect, useRef, useState } from "react";
import { formatReference, parseReference } from "../../lib/scripture/references";
import { isTranslationId, scriptureProvider, sliceChapter,
  type Passage, type ScriptureInline, type TranslationId } from "../../lib/scripture/provider";
import { ChapterPicker } from "./ChapterPicker";
import { ResponsiveSheet } from "./ResponsiveSheet";

const preferenceKey = "the-story-scripture-translation";
const names = { bsb: "BSB — Berean Standard Bible", web: "WEB — World English Bible" };
type LoadResult = { key: string; data: Passage } | { key: string; error: string };

function preferredTranslation(): TranslationId {
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    return isTranslationId(saved) ? saved : "bsb";
  } catch {
    return "bsb";
  }
}

function TranslationPicker({ value, onChange }: { value: TranslationId; onChange: (next: TranslationId) => void }) {
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !picker.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function close() {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  return <div className="scripture-translation" ref={picker}
    onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}
    onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }}>
    <button type="button" ref={trigger} aria-label={`Translation: ${value.toUpperCase()}`}
      aria-expanded={open} aria-controls={open ? "scripture-translations" : undefined}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        setOpen(!open);
      }}>
      {value.toUpperCase()}
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
    {open && <div id="scripture-translations" className="scripture-translation__options" role="group" aria-label="Available translations">
      {(["bsb", "web"] as const).map((edition) => (
        <button type="button" key={edition} aria-pressed={edition === value} onClick={() => {
          onChange(edition);
          close();
        }}>{names[edition]}</button>
      ))}
    </div>}
  </div>;
}

function ScriptureNote({ note }: { note: Extract<ScriptureInline, { kind: "note" }> }) {
  const [open, setOpen] = useState(false);
  const label = note.style === "x" ? "cross-reference" : "footnote";
  return <span className="scripture-note">
    <button type="button" aria-label={`${open ? "Hide" : "Show"} ${label}`} aria-expanded={open}
      onClick={() => setOpen(!open)}>{note.caller === "+" || note.caller === "-" ? (note.style === "x" ? "↗" : "†") : note.caller}</button>
    {open && <span className="scripture-note__text"><InlineText parts={note.parts} /></span>}
  </span>;
}

function InlineText({ parts }: { parts: ScriptureInline[] }) {
  return parts.map((part, index) => typeof part === "string" ? part :
    part.kind === "note" ? <ScriptureNote key={index} note={part} /> :
    <span key={index} className={`scripture-inline-${part.style}`}><InlineText parts={part.parts} /></span>);
}

export function ScriptureReader({ value, mobile, fromPlace, onClose, onAttach, onFind, onRead, compactBooks=false }: {
  onRead?: (value:string)=>void;
  compactBooks?: boolean;
  onFind?: (text:string)=>void;
  onAttach?: (reference:string)=>void;
  value: string;
  mobile: boolean;
  fromPlace: boolean;
  onClose: () => void;
}) {
  const [phrase,setPhrase] = useState("");
  const [selection,setSelection] = useState("");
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
    setPhrase("");
    setSelection("");
    setChapterNumber(next);
    row.current?.closest(".drawer-body")?.scrollTo({top:0});
    title.current?.closest(".place-drawer")?.querySelector(".responsive-sheet__body")?.scrollTo({ top: 0 });
    if (!mobile) title.current?.closest(".place-drawer")?.scrollTo({ top: 0 });
  }

  return <ResponsiveSheet className="place-drawer scripture-reader" mobile={mobile} labelId="scripture-heading"
    subject="Scripture" initialStop="full" closeLabel="Close Scripture reader" onClose={onClose} header={<>
      {!onRead && !onAttach && <button className="reading-back" onClick={onClose} type="button">
        <span aria-hidden="true">← </span>{fromPlace ? "Back to place details" : "Back to story"}
      </button>}
      <div className="scripture-title-row" ref={row}>
        {onRead ? <ChapterPicker label={label} edition={translation} compact={compactBooks} read={value=>{
          navigate(null); onRead(value);
        }}/> : <h2 ref={title} tabIndex={-1} id="scripture-heading">{label}</h2>}
        <TranslationPicker value={translation} onChange={(next) => {
          setTranslation(next);
          try { window.localStorage.setItem(preferenceKey, next); } catch { /* Storage can be disabled. */ }
        }} />
      </div>
    </>}>
      <div className="scripture-toolbar">
        {original && <nav aria-label="Scripture chapters" data-passage-selection={hasPassageSelection || undefined}>
          <button type="button" disabled={chapter <= 1} onClick={() => navigate(chapter - 1)} aria-label="Previous chapter">{onRead ? "←" : "Previous chapter"}</button>
          {hasPassageSelection && (chapterNumber ? <button type="button" onClick={() => navigate(null)}>Selected passage</button> :
            <button type="button" onClick={() => navigate(chapter)}>Read full chapter</button>)}
          <button type="button" disabled={chapter >= count} onClick={() => navigate(chapter + 1)} aria-label="Next chapter">{onRead ? "→" : "Next chapter"}</button>
        </nav>}
      </div>
      {!original ? <p role="status">This Scripture reference could not be recognized.</p>
        : !current ? <p role="status">Loading {translation.toUpperCase()} Scripture…</p>
        : "error" in current ? <p role="status">{current.error} <button type="button" onClick={() => setRetry(retry + 1)}>Try again</button></p>
        : <>
          {reading.some((item) => !item.complete) && <p className="scripture-notice" role="status">
            Some requested verse numbers are unavailable in {translation.toUpperCase()}. The text uses this edition’s numbering.
          </p>}
          {original.book.id === "psa" && <p className="scripture-notice">Psalm headings can affect verse numbering across editions.</p>}
          {onAttach && <button className="studio-attach" onClick={()=>onAttach(selection || label)}>+ Attach {selection || label}</button>}
          {onFind && phrase && <button onClick={()=>onFind(phrase)}>Find “{phrase}” on map</button>}
          <div className="scripture-text" key={key} onPointerUp={onAttach ? event=>{
            const selected=window.getSelection();
            const words=selected?.toString().trim().replace(/^[0-9]+|[.,;:!?]+$/g,"") ?? "";
            setPhrase(words.length<45 ? words : "");
            if(!selected?.rangeCount || selected.isCollapsed) return setSelection("");
            const range=selected.getRangeAt(0);
            const verses=Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-address]"))
              .filter(el=>range.intersectsNode(el)).map(el=>el.dataset.address!);
            if(verses.length) setSelection(original.book.name+" "+verses[0]+(verses.at(-1)===verses[0]?"":"–"+verses.at(-1)));
          }:undefined}>
            {reading.map((item) => <section key={item.number} aria-label={`Chapter ${item.number}`}>
              {reading.length > 1 && <h3>{original.book.name} {item.number}</h3>}
              {item.blocks.map((block, index) => block.style === "b" ? <div key={index} className="scripture-space" aria-hidden="true" /> :
                block.heading ? <p key={index} className="scripture-heading"><InlineText parts={block.heading} /></p> :
                <p key={index} data-scripture-style={block.style}>
                  {block.segments.map((segment, position) => <span key={position} data-address={onAttach && segment.verse ? item.number+":"+segment.verse : undefined} className={segment.highlighted ? "scripture-selected" : undefined}>
                    {segment.start && <sup className="scripture-verse">{segment.verse}</sup>}
                    <InlineText parts={segment.parts} />
                  </span>)}
                </p>)}
            </section>)}
          </div>
          <details className="scripture-attribution" key={translation}>
            <summary>About this translation</summary>
            <div>
              <p>{current.data.translation.edition}</p>
              <p>{current.data.translation.attribution}</p>
              <a href={current.data.translation.license} target="_blank" rel="noreferrer">About this edition</a>
              <a href={translation === "bsb" ? "https://berean.bible/" : "https://ebible.org/engwebp/"} target="_blank" rel="noreferrer">Read on the publisher’s site</a>
            </div>
          </details>
        </>}
    </ResponsiveSheet>;
}
