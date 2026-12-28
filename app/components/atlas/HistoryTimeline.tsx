import { Button } from "../ui/Button";
import { useState } from "react";
import type { usePolities } from "../../hooks/usePolities";
import { formatYear, fromIndex, yearIndex } from "../../lib/atlas/history";
import "./history.css";

export function HistoryCredit() {
  return <small className="history-credit">Approx. borders · Adapted from{" "}
    <a href="https://github.com/Seshat-Global-History-Databank/cliopatria" target="_blank" rel="noreferrer">Seshat Cliopatria</a>
    {" · "}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY&nbsp;4.0</a>
  </small>;
}

const position = (index: number) => ((index + 3400) / 5423) * 100 + "%";
const ticks = Array.from({ length: 55 }, (_, i) => -3400 + i * 100);

export function HistoryTimeline({ year, change, data, close }: {
  year: number;
  change: (year: number) => void;
  data: ReturnType<typeof usePolities>;
  close: () => void;
}) {
  const [editing, setEditing] = useState(false);

  const index = yearIndex(year);
  return <section className="history" aria-label="Timeline" data-atlas-overlay>
    <div className="history-track">
      <div className="history-ruler" aria-hidden="true">
        {ticks.map(tick => <span key={tick} className={tick % 500 === 0 ? "major" : ""}
          style={{ left: position(yearIndex(tick || 1)) }}>
          {tick % 1000 === 0 && <small className={tick % 2000 === 0 ? "" : "minor-date"}>{formatYear(tick || 1)}</small>}
        </span>)}
        <span className="marker" style={{ left: position(index) }} />
      </div>
      <input autoFocus type="range" aria-label="Historical year" min={-3400} max={2023} value={index}
        aria-valuetext={formatYear(year)} onChange={e => change(fromIndex(e.target.valueAsNumber))} />
      <div className="history-date" style={{ left: `clamp(52px, ${position(index)}, 100% - 52px)` }}>
        {editing ? <input className="year-entry" aria-label="Jump to year" type="text" inputMode="numeric"
          pattern="[0-9]{1,4}" maxLength={4} defaultValue={Math.abs(year)} autoFocus
          onFocus={e => e.target.select()} onKeyDown={e => {
            if (e.key === "Escape") { e.preventDefault(); setEditing(false); }
            if (e.key === "Enter") e.currentTarget.blur();
          }} onBlur={e => {
            const value = Number(e.target.value);
            if (e.target.validity.valid && value >= 1 && value <= (year < 0 ? 3400 : 2024)) {
              change(value * Math.sign(year));
            }
            setEditing(false);
          }} /> : <Button className="year-entry" title="Enter year within this era" onClick={() => setEditing(true)}>
          {formatYear(year)}
        </Button>}
      </div>
    </div>
    <Button className="history-close" aria-label="Close timeline" onClick={close}>×</Button>
    <footer>
      {data.failed ? <Button onClick={data.retry}>Regions unavailable · Retry</Button> :
        data.loading && <span role="status">Loading regions…</span>}
      <HistoryCredit />
    </footer>
  </section>;
}
