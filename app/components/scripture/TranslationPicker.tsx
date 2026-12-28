import { Button } from "../ui/Button";
import { useEffect, useRef, useState } from "react";
import type { TranslationId } from "../../lib/scripture/provider";

const names = { bsb: "BSB — Berean Standard Bible", web: "WEB — World English Bible" };

export function TranslationPicker({ value, onChange }: { value: TranslationId; onChange: (next: TranslationId) => void }) {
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
    <Button ref={trigger} aria-label={`Translation: ${value.toUpperCase()}`}
      aria-expanded={open} aria-controls={open ? "scripture-translations" : undefined}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        setOpen(!open);
      }}>
      {value.toUpperCase()}
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Button>
    {open && <div id="scripture-translations" className="scripture-translation__options" role="group" aria-label="Available translations">
      {(["bsb", "web"] as const).map((edition) => (
        <Button key={edition} aria-pressed={edition === value} onClick={() => {
          onChange(edition);
          close();
        }}>{names[edition]}</Button>
      ))}
    </div>}
  </div>;
}
