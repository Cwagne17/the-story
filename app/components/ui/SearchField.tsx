import { useId, useState, type ComponentProps, type KeyboardEvent } from "react";

type Props = Omit<ComponentProps<"input">, "onChange" | "value"> & {
  value: string;
  onQuery: (query: string) => void;
};

export function SearchField({ onQuery, ...props }: Props) {
  return <input type="search" autoComplete="off" {...props} onChange={event => onQuery(event.target.value)} />;
}

// Keep focus on the input while navigating results, including inside a mobile dialog.
export function useCombobox<T>({ open, items, show, close, choose, wrap = false }: {
  open: boolean;
  items: T[];
  show: () => void;
  close: () => void;
  choose: (item: T) => void;
  wrap?: boolean;
}) {
  const list = useId();
  const [index, setIndex] = useState(0);
  const active = Math.min(index, items.length - 1);
  const optionId = (i: number) => list + "-" + i;

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      if (active >= 0) choose(items[active]);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) show();
      if (!items.length) return;
      const target = open ? active + (event.key === "ArrowDown" ? 1 : -1) : 0;
      const next = wrap ? (target + items.length) % items.length : Math.max(0, Math.min(target, items.length - 1));
      setIndex(next);
      requestAnimationFrame(() => document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" }));
    }
  }

  return {
    list, active, setIndex,
    input: {
      role: "combobox", "aria-autocomplete": "list", "aria-expanded": open,
      "aria-controls": open ? list : undefined,
      "aria-activedescendant": open && active >= 0 ? optionId(active) : undefined,
      onKeyDown,
    } as const,
    option: (i: number) => ({
      role: "option", id: optionId(i),
      onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
      onClick: () => choose(items[i]),
    }),
  };
}
