import { z } from "zod";
import type { Draft } from "../studio/story";

export const maxBytes = 8_000_000;
const id = z.uuid();
const revision = z.number().int().positive();
export const storyInfo = z.object({
  id, revision, title: z.string(), updated: z.string(), scenes: z.number().int().positive(),
});
export type StoryInfo = z.infer<typeof storyInfo>;
export type CloudStory = { info: StoryInfo; draft: Draft };
const cursor = z.object({ id, updated: z.string().max(40) });
export const page = z.object({ items: z.array(storyInfo), cursor: cursor.optional() });
export const request = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("list"), cursor: cursor.optional() }),
  z.strictObject({ action: z.literal("open"), id }),
  z.strictObject({ action: z.literal("upload") }),
  z.strictObject({ action: z.literal("save"), upload: id, target: z.object({ id, revision }).optional() }),
  z.strictObject({ action: z.literal("delete"), id, revision }),
]);
export type Request = z.infer<typeof request>;
