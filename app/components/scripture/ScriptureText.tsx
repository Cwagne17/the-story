import { Button } from "../ui/Button";
import { useState } from "react";
import type { Chapter, ScriptureInline, sliceChapter } from "../../lib/scripture/provider";

function ScriptureNote({ note, hover }: { hover?: boolean } & { note: Extract<ScriptureInline, { kind: "note" }> }) {
  const [open, setOpen] = useState(false);
  const [bottom, setBottom] = useState(false);
  const label = note.style === "x" ? "cross-reference" : "footnote";
  function position(marker: HTMLElement) {
    const top = marker.closest(".drawer-body")?.getBoundingClientRect().top ?? 0;
    setBottom(marker.getBoundingClientRect().top - top < 170);
  }
  if (hover)
    return (
      <span
        className="verse-note"
        tabIndex={0}
        aria-label={label}
        onPointerEnter={(e) => position(e.currentTarget)}
        onFocus={(e) => position(e.currentTarget)}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <sup>{note.caller === "+" || note.caller === "-" ? (note.style === "x" ? "↗" : "†") : note.caller}</sup>
        <span role="tooltip" data-below={bottom || undefined}>
          <InlineText parts={note.parts} hover />
        </span>
      </span>
    );
  return (
    <span className="scripture-note">
      <Button
        type="button"
        aria-label={`${open ? "Hide" : "Show"} ${label}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {note.caller === "+" || note.caller === "-" ? (note.style === "x" ? "↗" : "†") : note.caller}
      </Button>
      {open && (
        <span className="scripture-note__text">
          <InlineText parts={note.parts} />
        </span>
      )}
    </span>
  );
}

function InlineText({ parts, hover }: { parts: ScriptureInline[]; hover?: boolean }) {
  return parts.map((part, index) =>
    typeof part === "string" ? (
      part
    ) : part.kind === "note" ? (
      <ScriptureNote key={index} note={part} hover={hover} />
    ) : (
      <span key={index} className={`scripture-inline-${part.style}`}>
        <InlineText parts={part.parts} hover={hover} />
      </span>
    ),
  );
}

type Reading = Pick<Chapter, "number"> & ReturnType<typeof sliceChapter>;

export function ScriptureText({ reading, book, hoverNotes, selection, highlight, toggle }: {
  reading: Reading[];
  book: string;
  hoverNotes: boolean;
  selection: string[];
  highlight: (address: string) => string | undefined;
  toggle?: (address: string) => void;
}) {
  return (
    <div className="scripture-text">
      {reading.map((item) => (
        <section key={item.number} aria-label={`Chapter ${item.number}`}>
          {reading.length > 1 && (
            <h3>
              {book} {item.number}
            </h3>
          )}
          {item.blocks.map((block, index) =>
            block.style === "b" ? (
              <div key={index} className="scripture-space" aria-hidden="true" />
            ) : block.heading ? (
              <p key={index} className="scripture-heading">
                <InlineText parts={block.heading} hover={hoverNotes} />
              </p>
            ) : (
              <p key={index} data-scripture-style={block.style}>
                {block.segments.map((segment, position) => {
                  const address = segment.verse ? item.number + ":" + segment.verse : "";
                  const selectable = !!address && !!toggle;
                  const color = highlight(address);
                  return (
                    <span
                      key={position}
                      data-address={selectable ? address : undefined}
                      className={segment.highlighted ? "scripture-selected" : undefined}
                      style={color ? { backgroundColor: color + "50" } : undefined}
                      role={selectable ? "button" : undefined}
                      aria-pressed={selectable ? selection.includes(address) : undefined}
                      tabIndex={selectable && segment.start ? 0 : undefined}
                      onClick={selectable ? () => toggle?.(address) : undefined}
                      onKeyDown={
                        selectable
                          ? (e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                toggle?.(address);
                              }
                            }
                          : undefined
                      }
                    >
                      {segment.start && <sup className="scripture-verse">{segment.verse}</sup>}
                      <InlineText parts={segment.parts} hover={hoverNotes} />
                    </span>
                  );
                })}
              </p>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
