import { useState } from "react";
import type { usePolities } from "../../hooks/usePolities";
import { formatYear, fromIndex, yearIndex } from "../../lib/atlas/history";
import type { Polity } from "../../lib/atlas/types";
import "./history.css";

export function HistoryCredit() {
  return <small className="history-credit">Approx. borders · Adapted from{" "}
    <a href="https://github.com/Seshat-Global-History-Databank/cliopatria" target="_blank" rel="noreferrer">Seshat Cliopatria</a>
    {" · "}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY&nbsp;4.0</a>
  </small>;
}

export function HistoryTimeline({ year, change, data, close, locate }: {
  year: number;
  change: (year: number) => void;
  data: ReturnType<typeof usePolities>;
  close: () => void;
  locate: (row: Polity) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const current = data.rows.find(row => row.name === name);
  const index = yearIndex(year);
  return <section className="history" aria-label="Historical timeline" data-atlas-overlay>
    <div className="history-controls">
      <button disabled={year === -3400} aria-label="Previous year" onClick={() => change(fromIndex(index - 1))}>←</button>
      {editing ? <input className="year-entry" aria-label="Jump to year" type="number" min={1}
        max={year < 0 ? 3400 : 2024} defaultValue={Math.abs(year)} autoFocus
        onFocus={e => e.target.select()} onKeyDown={e => {
          if (e.key === "Escape") { e.preventDefault(); setEditing(false); }
          if (e.key === "Enter") e.currentTarget.blur();
        }} onBlur={e => {
          if (e.target.validity.valid && e.target.value) change(e.target.valueAsNumber * Math.sign(year));
          setEditing(false);
        }} /> : <button className="year-entry" title="Enter year within this era" onClick={() => setEditing(true)}>
        {formatYear(year)}
      </button>}
      <button disabled={year === 2024} aria-label="Next year" onClick={() => change(fromIndex(index + 1))}>→</button>
      {data.failed ? <button onClick={data.retry}>Retry regions</button> :
        <select aria-label="Find a polity" value={current?.name ?? ""} onChange={e => {
          const row = data.rows.find(r => r.name === e.target.value);
          setName(e.target.value);
          if (row) locate(row);
        }}>
          <option value="">{data.loading ? "Loading…" : data.rows.length + " polities"}</option>
          {data.rows.map(r => <option value={r.name} key={r.name}>{r.name}</option>)}
        </select>}
      <button aria-label="Close timeline" onClick={close}>×</button>
    </div>
    <div className="history-track">
      <input autoFocus type="range" aria-label="Historical year" min={-3400} max={2023} value={index}
        aria-valuetext={formatYear(year)} onChange={e => change(fromIndex(e.target.valueAsNumber))} />
      <div aria-hidden="true"><span>3400 BCE</span><span>1 CE</span><span>2024 CE</span></div>
    </div>
    <footer>
      <span role="status">{data.failed ? "Regions unavailable" : current
        ? current.name + " · " + formatYear(current.start) + " – " + formatYear(current.end)
        : name && !data.loading ? name + " · No record this year" : "Historical timeline"}</span>
      <HistoryCredit />
    </footer>
  </section>;
}
