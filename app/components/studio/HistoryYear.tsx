import { useState } from "react";

export function HistoryYear({ label, year, change }: {
  label: string;
  year?: number;
  change: (year?: number) => void;
}) {
  const [defaultEra, setDefaultEra] = useState("BCE");
  const era = year ? year < 0 ? "BCE" : "CE" : defaultEra;
  return <div className="studio-pair">
    <label>{label}
      <input type="number" placeholder="Optional" min={1} max={era === "BCE" ? 3400 : 2024}
        value={year ? Math.abs(year) : ""} onChange={e => {
          if (e.target.validity.valid) {
            setDefaultEra(era);
            change(e.target.value ? e.target.valueAsNumber * (era === "BCE" ? -1 : 1) : undefined);
          }
        }} />
    </label>
    <label>Era
      <select aria-label={label + " era"} value={era} onChange={e => {
        setDefaultEra(e.target.value);
        if (year) change(-year);
      }}>
        <option>BCE</option>
        <option disabled={!!year && year < -2024}>CE</option>
      </select>
    </label>
  </div>;
}
