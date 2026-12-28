import { Button } from "../ui/Button";
import { SearchField } from "../ui/SearchField";
import { useEffect, useRef, useState } from "react";
import { bibleBooks, parseReference, formatReference } from "../../lib/scripture/references";
import { scriptureProvider, type TranslationId } from "../../lib/scripture/provider";

export function ChapterPicker({
  label,
  edition,
  compact,
  read,
}: {
  label: string;
  edition: TranslationId;
  compact: boolean;
  read: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState("");
  const [chapters, setChapters] = useState<Record<string, number>>();
  const [failed, setFailed] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    let current = true;
    search.current?.focus({ preventScroll: true });
    search.current?.select();
    scriptureProvider
      .translations()
      .then((list) => {
        if (current) setChapters(list.find((t) => t.id === edition)?.chapters);
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [edition, open, compact]);
  const reference = parseReference(query);
  const term = query.toLowerCase().replace(/\s/g, "");
  const matches = !term
    ? []
    : bibleBooks.filter((book) =>
        reference
          ? book.id === reference.book.id
          : book.name.toLowerCase().replace(/\s/g, "").includes(term) || book.id.includes(term),
      );
  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }
  function choose(value: string) {
    close();
    read(value);
  }
  return (
    <>
      <Button
        id="scripture-heading"
        className="chapter-trigger"
        ref={trigger}
        aria-expanded={open}
        onClick={() => {
          setQuery(label);
          setExpanded(parseReference(label)?.book.id ?? "");
          setFailed(false);
          setOpen(true);
        }}
      >
        {label}
      </Button>
      {open && (
        <div
          className="book-picker"
          role="group"
          aria-label="Choose a chapter"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close();
            }
          }}
        >
          <form
            className="lookup"
            onSubmit={(e) => {
              e.preventDefault();
              if (reference) choose(formatReference(reference));
              else if (matches.length === 1) setExpanded(matches[0].id);
            }}
          >
            <SearchField
              ref={search}
              aria-label="Bible passage"
              placeholder="Find a book or passage…"
              value={query}
              onQuery={(value) => {
                setQuery(value);
                setExpanded("");
              }}
            />
            {reference && <Button type="submit">Read</Button>}
            <Button aria-label="Close chapter picker" onClick={close}>
              ×
            </Button>
          </form>
          <div className="book-results">
            {failed && <p role="alert">Could not load books. Reopen to try again.</p>}
            {term && !matches.length && <p role="status">No matching book</p>}
            {matches.map((book) => {
              const visible = !compact || expanded === book.id;
              return (
                <div key={book.id}>
                  {compact ? (
                    <Button
                      className="book-toggle"
                      aria-expanded={visible}
                      onClick={(e) => {
                        setExpanded(visible ? "" : book.id);
                        const button = e.currentTarget;
                        if (!visible)
                          requestAnimationFrame(() => {
                            const list = button.closest(".book-results");
                            if (list)
                              list.scrollTop += button.getBoundingClientRect().top - list.getBoundingClientRect().top;
                          });
                      }}
                    >
                      {book.name}
                      <span aria-hidden>{visible ? "−" : "+"}</span>
                    </Button>
                  ) : (
                    <h3>{book.name}</h3>
                  )}
                  {visible && (
                    <div className="chapter-grid">
                      {Array.from({ length: chapters?.[book.id] ?? 0 }, (_, i) => {
                        const value = book.name + " " + (i + 1);
                        return (
                          <Button
                            key={value}
                            aria-label={value}
                            aria-current={label === value}
                            onClick={() => choose(value)}
                          >
                            {i + 1}
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
