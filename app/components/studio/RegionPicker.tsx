import { useId, useState } from "react";

type Option = { id: string; name: string; group: string };

export function RegionPicker({ options, value, select }: {
  options: Option[];
  value: string;
  select: (option: Option) => void;
}) {
  const list = useId();
  const [query, setQuery] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const open = query !== null;
  const selected = options.find(option => option.id === value);
  const matches = options.filter(option => option.name.toLowerCase().includes(query?.trim().toLowerCase() ?? ""));
  const active = Math.min(index, matches.length - 1);
  function choose(option: Option) {
    select(option);
    setQuery(null);
  }
  return <div className="region-picker">
    <label>Region area
      <input role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={open}
        aria-controls={list} aria-activedescendant={open && active >= 0 ? list + active : undefined}
        placeholder="Search or choose a region" value={query ?? selected?.name ?? ""}
        onFocus={() => { setQuery(""); setIndex(0); }}
        onClick={() => { if (!open) setQuery(""); }}
        onBlur={() => setQuery(null)}
        onChange={event => { setQuery(event.target.value); setIndex(0); }}
        onKeyDown={event => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            setQuery(null);
          } else if (event.key === "Enter" && open) {
            event.preventDefault();
            if (matches[active]) choose(matches[active]);
          } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) setQuery("");
            const next = open ? Math.max(0, Math.min(matches.length - 1, active + (event.key === "ArrowDown" ? 1 : -1))) : 0;
            setIndex(next);
            document.getElementById(list + next)?.scrollIntoView({ block: "nearest" });
          }
        }} />
    </label>
    <div id={list} role="listbox" aria-label="Region areas" hidden={!open}>
      {matches.map((option, i) => <div key={option.id}>
        {matches[i - 1]?.group !== option.group && <small>{option.group}</small>}
        <div role="option" id={list + i} aria-selected={option.id === value} data-active={i === active}
          onMouseDown={e => e.preventDefault()} onClick={() => choose(option)}>
          {option.name}{option.id === value && " ✓"}
        </div>
      </div>)}
      {!matches.length && <small>No matching regions</small>}
    </div>
  </div>;
}
