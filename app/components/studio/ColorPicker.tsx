import { colors } from "../../lib/studio/story";

const palette = { Gold: "#f2d69a", ...colors };

export function ColorPicker({
  value,
  change,
  overlay = false,
}: {
  value: string;
  change: (color: string) => void;
  overlay?: boolean;
}) {
  return (
    <fieldset>
      <legend>{overlay ? "Overlay color" : "Color"}</legend>
      <div className="swatches" data-marker={!overlay || undefined}>
        {Object.entries(overlay ? colors : palette).map(([name, color]) => (
          <button
            type="button"
            key={name}
            title={name}
            aria-label={name}
            aria-pressed={value === color}
            style={{ backgroundColor: color }}
            onClick={() => change(color)}
          >
            {value === color ? "✓" : ""}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
