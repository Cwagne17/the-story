import { SearchField, useCombobox } from "../ui/SearchField";
import { useState } from "react";

type Option = { id: string; name: string; group: string };

export function RegionPicker({ options, value, select }: {
  options: Option[];
  value: string;
  select: (option: Option) => void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const open = query !== null;
  const selected = options.find(option => option.id === value);
  const matches = options.filter(option => option.name.toLowerCase().includes(query?.trim().toLowerCase() ?? ""));
  const combo = useCombobox({ open, items: matches, choose, show: () => setQuery(""), close: () => setQuery(null) });
  function choose(option: Option) {
    select(option);
    setQuery(null);
  }
  return <div className="region-picker">
    <label>Region area
      <SearchField {...combo.input} type="text" placeholder="Search or choose a region"
        value={query ?? selected?.name ?? ""}
        onFocus={() => { setQuery(""); combo.setIndex(0); }}
        onClick={() => { if (!open) setQuery(""); }}
        onBlur={() => setQuery(null)}
        onQuery={value => { setQuery(value); combo.setIndex(0); }} />
    </label>
    <div id={combo.list} role="listbox" aria-label="Region areas" hidden={!open}>
      {matches.map((option, i) => <div key={option.id}>
        {matches[i - 1]?.group !== option.group && <small>{option.group}</small>}
        <div {...combo.option(i)} aria-selected={option.id === value} data-active={i === combo.active}>
          {option.name}{option.id === value && " ✓"}
        </div>
      </div>)}
      {!matches.length && <small>No matching regions</small>}
    </div>
  </div>;
}
