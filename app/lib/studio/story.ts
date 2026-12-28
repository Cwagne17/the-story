import { z } from "zod";
import { INITIAL_CENTER, INITIAL_ZOOM, STORY_HIDDEN_LAYERS } from "../atlas/constants";
import type { AtlasStory } from "../atlas/stories";
import type { AtlasMapScene } from "../atlas/types";
import { parseReference } from "../scripture/references";

export const colors = {
  Ochre: "#d8ac61",
  Clay: "#d47c58",
  Rose: "#da8e98",
  Plum: "#b69aca",
  Slate: "#81a5ca",
  Teal: "#60bab0",
  Sage: "#9ec895",
  Olive: "#c3c576",
};
const text = z.string();
const point = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const ring = z
  .array(point)
  .min(4)
  .refine((points) => {
    const last = points.at(-1);
    return (
      last &&
      last[0] === points[0][0] &&
      last[1] === points[0][1] &&
      points.slice(1).reduce((area, [x, y], i) => area + points[i][0] * y - points[i][1] * x, 0) !== 0
    );
  }, "Close each ring and enclose an area.");
const polygon = z.array(ring).min(1);
export const geometry = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Polygon"), coordinates: polygon }),
  z.object({ type: z.literal("MultiPolygon"), coordinates: z.array(polygon).min(1) }),
]);
export function parseArea(raw: string) {
  const value = JSON.parse(raw);
  return geometry.parse(value?.type === "Feature" ? value.geometry : value);
}
const orientation = { bearing: z.number().optional(), pitch: z.number().min(0).max(85).optional() };
const zoom = z.number().min(0).max(24);
const named = { name: text, anchor: point };
const color = z.string().regex(/^#[a-f0-9]{6}$/i);
const year = z.number().int().min(-3400).max(2024).refine(value => value !== 0).optional();
const mapSchema = z.strictObject({
  customPlaces: z
    .array(
      z.object({
        id: z.string().startsWith("custom-"),
        name: text,
        longitude: z.number().min(-180).max(180),
        latitude: z.number().min(-90).max(90),
      }),
    )
    .refine((items) => new Set(items.map((p) => p.id)).size === items.length)
    .optional(),
  placeColors: z.record(text, color).optional(),
  routeStyles: z.array(z.object({ color, line: z.enum(["solid", "dotted"]) })).optional(),
  camera: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("center"), center: point, zoom, ...orientation }),
    z.object({ kind: z.literal("bounds"), bounds: z.tuple([point, point]), maxZoom: zoom.optional(), ...orientation }),
  ]),
  placeIds: z.array(text).optional(),
  proposedPlaceIds: z.array(text).optional(),
  placeNames: z.record(text, text).optional(),
  contextPlaces: z.array(z.union([z.object(named), z.object({ placeId: text, name: text.optional() })])).optional(),
  regions: z
    .array(
      z.object({
        ...named,
        polity: text.min(1).optional(),
        labelSide: z.literal("west").optional(),
        shapePlaceId: text.optional(),
        area: geometry.optional(),
        color: z
          .string()
          .regex(/^#[0-9a-f]{6}$/i)
          .optional(),
      }),
    )
    .optional(),
  rivers: z.array(z.object({ ...named, placeId: text })).optional(),
  routes: z.array(z.array(z.union([text, point])).min(2)).optional(),
  hiddenLayers: z.array(z.enum(["major", "important", "minor", "labels", "regions"])).optional(),
  historicalPeriodId: text.optional(),
});
export const storySchema = z
  .strictObject({
    version: z.literal(1),
    year,
    id: text,
    title: text,
    tab: text,
    tags: z.array(text),
    scenes: z
      .array(
        z.strictObject({
          id: text,
          title: text,
          tab: text,
          chapter: text,
          year,
          body: text,
          routeLabels: z.array(text).optional(),
          highlights: z.record(z.string(), z.string().regex(/^#[a-f0-9]{6}$/i)).optional(),
          references: z.array(text.max(120).refine((v) => !!parseReference(v))),
          map: mapSchema,
        }),
      )
      .min(1),
  })
  .refine((s) => new Set(s.scenes.map((item) => item.id)).size === s.scenes.length, "Scene IDs must be unique.")
  // Preserve dates from drafts created before years belonged exclusively to scenes.
  .transform(({ year, ...story }) => year === undefined ? story : {
    ...story, scenes: story.scenes.map(scene => ({ ...scene, year: scene.year ?? year })),
  });

export type Scene = Omit<z.infer<typeof storySchema>["scenes"][number], "map"> & { map: AtlasMapScene };
export type Draft = Omit<z.infer<typeof storySchema>, "scenes"> & { scenes: Scene[] };

export function blankScene(): Scene {
  return {
    id: crypto.randomUUID(),
    title: "",
    tab: "",
    chapter: "",
    references: [],
    body: "",
    map: { camera: { kind: "center", center: INITIAL_CENTER, zoom: INITIAL_ZOOM }, hiddenLayers: STORY_HIDDEN_LAYERS },
  };
}
export function blankStory(): Draft {
  return { version: 1, id: crypto.randomUUID(), title: "", tab: "", tags: [], scenes: [blankScene()] };
}
export function copyStory(story: AtlasStory): Draft {
  return {
    version: 1,
    id: story.id,
    title: story.title,
    tab: "",
    tags: [story.period],
    scenes: story.scenes.map((scene) => ({
      id: scene.id,
      title: scene.title,
      tab: scene.label,
      chapter: "",
      map: scene.map,
      references: [scene.passage, ...(scene.relatedPassages ?? [])],
      body: [
        scene.summary,
        scene.mapNote,
        ...Object.entries(scene.regionNotes ?? {}).map(([name, note]) => `**${name}** — ${note}`),
        scene.sources.map((s) => `[${s.title}](${s.url})`).join(" · "),
      ].join("\n\n"),
    })),
  };
}
