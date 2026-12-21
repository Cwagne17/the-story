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
        <button aria-label="Clear verse selection" onClick={close}>
          ×
        </button>
      </div>
      <div className="verse-colors">
        {Object.entries(highlightColors).map(([name, color]) => (
          <button
            key={name}
            aria-pressed={activeColors.every((c) => c === color)}
            aria-label={"Highlight " + name}
            title={name}
            onClick={() => highlight(color)}
          >
            <span style={{ backgroundColor: color }} />
          </button>
        ))}
        <button aria-label="Remove highlight" title="Remove highlight" onClick={() => highlight()}>
          <span />
        </button>
      </div>
      <button className="primary" onClick={attach}>
        <span aria-hidden="true">+</span> Add {references.length === 1 ? "reference" : "references"}
      </button>
    </div>
  );
}
