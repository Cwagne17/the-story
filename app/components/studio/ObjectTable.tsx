import { Button } from "../ui/Button";
import type { ReactNode } from "react";

type Row = {
  id: string | number;
  color: string;
  label?: string;
  cells: ReactNode[];
  select: () => void;
};

export function ObjectTable({ kind, columns, rows }: {
  kind: "place" | "route" | "region";
  columns: string[];
  rows: Row[];
}) {
  if (!rows.length) return <p>Use + to add a {kind}.</p>;
  return <div className={`object-table ${kind}-table`}>
    <div>
      <span>Color</span>
      {columns.map(column => <span key={column}>{column}</span>)}
    </div>
    {rows.map(row => (
      <Button key={row.id} aria-label={row.label} onClick={row.select}>
        <span className="object-swatch" style={{ backgroundColor: row.color }} title={row.color} />
        {row.cells.map((cell, i) => (
          <span key={columns[i]} className={kind === "region" && i === 1 ? "region-data" : undefined}>{cell}</span>
        ))}
      </Button>
    ))}
  </div>;
}
