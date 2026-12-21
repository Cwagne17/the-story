// Preserve verse bridges from the edition and never fill gaps in a selection.
export function selectedReferences(book: string, addresses: string[]) {
  const groups: { chapter: number; start: number; end: number }[] = [];
  const parts = addresses.map((address) => address.split(/[:-]/).map(Number)).sort(([a, b], [c, d]) => a - c || b - d);
  for (const [chapter, start, end = start] of parts) {
    const last = groups.at(-1);
    if (last && last.chapter === chapter && start <= last.end + 1) last.end = Math.max(last.end, end);
    else groups.push({ chapter, start, end });
  }
  return groups.map(({ chapter, start, end }) => book + " " + chapter + ":" + start + (end === start ? "" : "–" + end));
}

export const highlightColors = {
  Gold: "#f2ce60",
  Sage: "#94d49c",
  Sky: "#7fc7e7",
  Apricot: "#ffad72",
  Orchid: "#db98d3",
};
