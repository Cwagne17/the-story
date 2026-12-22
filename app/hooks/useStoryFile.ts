import { saveStory } from "../lib/library/client";
import type { CloudStory, StoryInfo } from "../lib/library/contract";
import { useCallback, useEffect, useRef, useState } from "react";
import { blankStory, storySchema, type Draft } from "../lib/studio/story";

const restoredMessage = "Draft restored";
const recovery = "the-story-studio-v1";
type PickerWindow = Window & {
  showSaveFilePicker?: (options: { suggestedName: string }) => Promise<FileSystemFileHandle>;
  showOpenFilePicker?: () => Promise<FileSystemFileHandle[]>;
};

const cancelled = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

export function useStoryFile(placeIds: ReadonlySet<string>, signedIn: boolean, openedStory?: CloudStory) {
  const browser = window as PickerWindow;
  const [initial] = useState(() => {
    if (openedStory) return { draft: openedStory.draft };
    try {
      const stored = localStorage.getItem(recovery);
      if (stored) return { draft: storySchema.parse(JSON.parse(stored)), restored: true };
    } catch {
      return { draft: blankStory(), blocked: true };
    }
    return { draft: blankStory() };
  });
  const [draft, setDraft] = useState<Draft>(initial.draft);
  const [saved, setSaved] = useState<Draft | null>(initial.restored ? null : initial.draft);
  const [notice, setNotice] = useState(initial.restored ? restoredMessage : "");
  const [cloud, setCloud] = useState<StoryInfo | undefined>(openedStory?.info);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState(!initial.blocked);
  const file = useRef<{ handle: FileSystemFileHandle; modified: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [undoStack, setUndoStack] = useState<Draft[]>([]);
  useEffect(() => {
    if (!local || cloud) return;
    try {
      localStorage.setItem(recovery, JSON.stringify(draft));
    } catch {
      queueMicrotask(() => setLocal(false));
    }
  }, [draft, local, cloud]);

  useEffect(() => {
    if ((!cloud && local) || saved === draft) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, saved, local, cloud]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), notice === restoredMessage ? 3000 : 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function change(next: Draft) {
    setUndoStack([...undoStack.slice(-39), draft]);
    setDraft(next);
    setNotice("");
  }
  function undo() {
    const prior = undoStack.at(-1);
    setUndoStack(undoStack.slice(0, -1));
    if (prior) {
      setDraft(prior);
      setNotice("Change undone");
    }
  }
  function replace(next: Draft, linked?: typeof file.current, opened = false) {
    if (draft !== saved && !confirm("Replace your current draft? Save first to keep a file copy.")) return false;
    setCloud(undefined);
    setPaused(false);
    file.current = linked ?? null;
    setUndoStack([]);
    setSaved(opened ? next : null);
    setDraft(next);
    setNotice(opened ? "Opened" : "");
    return true;
  }
  async function read(source: File, handle?: FileSystemFileHandle) {
    try {
      if (source.size > 8_000_000) throw Error();
      const next = storySchema.parse(JSON.parse(await source.text()));
      const missing = next.scenes.some(({ map }) => {
        const customIds = new Set(map.customPlaces?.map((p) => p.id));
        const unknown = (id: string) => !placeIds.has(id) && !customIds.has(id);
        return (
          map.placeIds?.some(unknown) ||
          map.routes?.some((segment) => segment.some((stop) => typeof stop === "string" && unknown(stop)))
        );
      });
      if (missing) {
        setNotice("This file references a place outside the atlas.");
        return false;
      }
      return replace(next, handle ? { handle, modified: source.lastModified } : null, true);
    } catch {
      setNotice("Cannot open this file. Choose a valid Studio v1 JSON file up to 8 MB.");
    }
  }
  async function open() {
    if (!browser.showOpenFilePicker) return input.current?.click();
    try {
      const [handle] = await browser.showOpenFilePicker();
      return await read(await handle.getFile(), handle);
    } catch (error) {
      if (!cancelled(error)) setNotice("Cannot open file. Check permissions.");
    }
  }
  const name = (draft.title.trim() || "story").replace(/[^\p{L}\p{N} _-]/gu, "-") + ".json";
  const sync = useCallback(async (copy = false) => {
    if (busy || !signedIn) return;
    setBusy(true);
    try {
      const info = await saveStory(draft, copy ? undefined : cloud);
      setCloud(info);
      setSaved(draft);
      setPaused(false);
      file.current = null;
      setNotice("");
    } catch (error) {
      setPaused(true);
      setNotice(error instanceof Error && error.message.length < 100 ? error.message : "Sync failed. Try saving again.");
    } finally {
      setBusy(false);
    }
  }, [busy, signedIn, draft, cloud]);
  useEffect(() => {
    if (!cloud || paused || busy || draft === saved) return;
    const timer = window.setTimeout(() => void sync(), 2000);
    return () => window.clearTimeout(timer);
  }, [cloud, paused, busy, draft, saved, sync]);

  async function saveLocal() {
    if (busy) return;
    setBusy(true);
    try {
      const data = JSON.stringify(
        storySchema.parse({ ...draft, tags: draft.tags.map((tag) => tag.trim()).filter(Boolean) }),
        null,
        2,
      );
      const blob = new Blob([data], { type: "application/json" });
      if (blob.size > 8_000_000) return setNotice("Story exceeds 8 MB. Simplify custom areas.");
      if (cloud || !browser.showSaveFilePicker) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 5000);
        if (!cloud) setSaved(draft);
        setNotice("JSON download requested");
        return;
      }
      const target = file.current;
      const handle = target?.handle ?? (await browser.showSaveFilePicker({ suggestedName: name }));
      if (target && (await handle.getFile()).lastModified !== target.modified) {
        file.current = null;
        setNotice("File changed elsewhere. Save again to choose a new file or reopen.");
        return;
      }
      const stream = await handle.createWritable();
      await stream.write(blob);
      await stream.close();
      file.current = { handle, modified: (await handle.getFile()).lastModified };
      setSaved(draft);
      setNotice("");
    } catch (error) {
      if (!cancelled(error)) {
        file.current = null;
        setNotice("Save failed. Save again to choose another file.");
      }
    } finally {
      setBusy(false);
    }
  }
  return {
    draft,
    change,
    undo,
    canUndo: !!undoStack.length,
    replace,
    open,
    read,
    cloud, signedIn, sync, saveLocal,
    save: cloud ? sync : saveLocal,
    input,
    busy,
    canSave: !!browser.showSaveFilePicker,
    dirty: saved !== draft,
    local,
    restored: notice === restoredMessage,
    notice: notice === restoredMessage ? "" : notice,
    setNotice,
  };
}
