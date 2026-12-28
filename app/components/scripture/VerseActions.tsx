import { Button } from "../ui/Button";
import { highlightColors } from "../../lib/scripture/selection";

export function VerseActions({
  activeColors,
  references,
  translation,
  highlight,
  attach,
  close,
}: {
  activeColors: (string | undefined)[];
  references: string[];
  translation: string;
  highlight: (color?: string) => void;
  attach: () => void;
  close: () => void;
}) {
  return (
    <div className="verse-actions" role="group" aria-label="Selected verses">
      <div>
        <strong>
          {references.join(", ")} <small>{translation.toUpperCase()}</small>
        </strong>
        <Button aria-label="Clear verse selection" onClick={close}>
          ×
        </Button>
      </div>
      <div className="verse-colors">
        {Object.entries(highlightColors).map(([name, color]) => (
          <Button
            key={name}
            aria-pressed={activeColors.every((c) => c === color)}
            aria-label={"Highlight " + name}
            title={name}
            onClick={() => highlight(color)}
          >
            <span style={{ backgroundColor: color }} />
          </Button>
        ))}
        <Button aria-label="Remove highlight" title="Remove highlight" onClick={() => highlight()}>
          <span />
        </Button>
      </div>
      <Button variant="primary" onClick={attach}>
        <span aria-hidden="true">+</span> Add {references.length === 1 ? "reference" : "references"}
      </Button>
    </div>
  );
}
