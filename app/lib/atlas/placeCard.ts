type Size = { width: number; height: number };
type Point = { x: number; y: number };

const edge = 16;
const headerClearance = 76;
const pinGap = 18;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export function positionPlaceCard(pin: Point, map: Size, card: Size): Point {
  const lastX = map.width - card.width - edge;
  const lastY = map.height - card.height - edge;
  const right = pin.x + pinGap;
  const left = pin.x - pinGap - card.width;
  const alongsideY = clamp(pin.y - 24, headerClearance, lastY);
  if (right <= lastX) return { x: Math.max(edge, right), y: alongsideY };
  if (left >= edge) return { x: Math.min(left, lastX), y: alongsideY };

  const centeredX = clamp(pin.x - card.width / 2, edge, lastX);
  const below = pin.y + pinGap;
  const above = pin.y - pinGap - card.height;
  if (below <= lastY) return { x: centeredX, y: Math.max(headerClearance, below) };
  if (above >= headerClearance) return { x: centeredX, y: Math.min(above, lastY) };
  return { x: centeredX, y: alongsideY };
}
