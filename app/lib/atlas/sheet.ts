const stops = ["collapsed", "expanded", "full"] as const;
export type SheetStop = (typeof stops)[number];

export function stepSheet(stop: SheetStop, direction: 1 | -1): SheetStop {
  return stops[Math.max(0, Math.min(stops.length - 1, stops.indexOf(stop) + direction))];
}

export function swipeSheet(stop: SheetStop, deltaY: number): SheetStop | "dismiss" | null {
  if (Math.abs(deltaY) < 40) return null;
  if (deltaY > 0 && stop === "collapsed") return "dismiss";
  return stepSheet(stop, deltaY < 0 ? 1 : -1);
}
