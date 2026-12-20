import type { Map } from "maplibre-gl";

export const waterNames = { A: "Sea wash", B: "Ocean depths", C: "Engraved waves" };
export type Water = keyof typeof waterNames;

// Wrap each noise grid at the edges so the watercolor tile repeats without seams.
function noiseGrid(size: number) {
  let seed = 304 + size;
  const grid = Float32Array.from({ length: size * size }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  });
  const value = (x: number, y: number) => grid[(y % size) * size + x % size];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = Math.floor(u * size);
    const y = Math.floor(v * size);
    const a = smooth(u * size - x);
    const b = smooth(v * size - y);
    const top = value(x, y) * (1 - a) + value(x + 1, y) * a;
    const bottom = value(x, y + 1) * (1 - a) + value(x + 1, y + 1) * a;
    return top * (1 - b) + bottom * b;
  };
}

function inkTile(engraved: boolean) {
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  const [broad, medium, fine, grain] = [6, 15, 47, size].map(noiseGrid);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = (y * size + x) * 4;
      const drift = broad(u, v);
      const detail = medium(u, v);
      const wash = drift + 0.55 * detail + 0.35 * fine(u, v) + 0.28 * grain(u, v);
      const crest = Math.cos(2 * Math.PI * 64 * v + 2 * drift + detail);
      const ink = engraved ? 0.3 * wash + Math.max(0, crest - 0.65) * (1.6 + detail) : wash;
      data[i] = ink > 0 ? 168 : 8;
      data[i + 1] = ink > 0 ? 203 : 26;
      data[i + 2] = ink > 0 ? 188 : 39;
      data[i + 3] = Math.min(255, Math.abs(ink) * (engraved ? 64 : 30));
    }
  }
  return { width: size, height: size, data };
}

export function applyWater(map: Map, variant: Water) {
  const pattern = variant === "C" ? "wave-ink" : "sea-wash";
  if (!map.hasImage(pattern)) map.addImage(pattern, inkTile(variant === "C"));
  if (!map.getLayer("water-ink")) {
    map.addLayer({
      id: "water-ink", type: "fill", source: "openmaptiles", "source-layer": "water",
      paint: { "fill-pattern": pattern },
    }, "waterway");
  } else {
    map.setPaintProperty("water-ink", "fill-pattern", pattern);
  }
  map.setPaintProperty("water", "fill-color", { A: "#305461", B: "#416b70", C: "#284753" }[variant]);
  map.setPaintProperty("depths", "color-relief-opacity", variant === "B" ? 0.94 : 0);
  map.setPaintProperty("water-ink", "fill-opacity", variant === "B" ? 0.6 : 1);
}
