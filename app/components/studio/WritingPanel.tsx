import type { Draft, Scene } from "../../lib/studio/story";
import { ScenePreview } from "./ScenePreview";

export function WritingPanel({
  panel,
  draft,
  index,
  change,
  edit,
  goToNotes,
  attach,
  read,
  address,
  setAddress,
}: {
  panel: "Scene" | "Story" | "Preview";
  draft: Draft;
  index: number;
  change: (next: Draft) => void;
  edit: (patch: Partial<Scene>) => void;
  goToNotes: () => void;
  attach: (value: string) => void;
  read: (value: string) => void;
  address: string;
  setAddress: (value: string) => void;
}) {
  const scene = draft.scenes[index];
  const preview = panel === "Preview";
  return (
    <>
      {panel === "Story" && (
        <>
          <label>
            Story title
            <input
              placeholder="Untitled story"
              value={draft.title}
              onChange={(e) => change({ ...draft, title: e.target.value })}
            />
          </label>
          <label>
            Short tab name
            <input
              placeholder={draft.title || "Optional"}
              value={draft.tab}
              onChange={(e) => change({ ...draft, tab: e.target.value })}
            />
          </label>
          <label>
            Tags
            <input
              placeholder="Journey, Egypt, Exodus"
              value={draft.tags.join(",")}
              onChange={(e) => change({ ...draft, tags: e.target.value ? e.target.value.split(",") : [] })}
            />
          </label>
          <button className="primary" onClick={() => goToNotes()}>
            Edit scene →
          </button>
        </>
      )}
      {panel === "Scene" && (
        <>
          <label>
            Scene name
            <input
              value={scene.title}
              placeholder={"Scene " + (index + 1)}
              onChange={(e) => edit({ title: e.target.value })}
            />
          </label>
          <div className="studio-pair">
            <label>
              Tab name
              <input value={scene.tab} placeholder="Optional" onChange={(e) => edit({ tab: e.target.value })} />
            </label>
            <label>
              Chapter
              <input value={scene.chapter} placeholder="Optional" onChange={(e) => edit({ chapter: e.target.value })} />
            </label>
          </div>
          <label>
            Scene text
            <textarea
              placeholder="Write your notes and cite sources here…"
              value={scene.body}
              onChange={(e) => edit({ body: e.target.value })}
            />
          </label>
          <small>Markdown · **bold** · *italic* · [source](https://…) · ![image credit](https://…)</small>
          <form
            className="lookup"
            onSubmit={(e) => {
              e.preventDefault();
              attach(address);
            }}
          >
            <input aria-label="Scripture reference" value={address} onChange={(e) => setAddress(e.target.value)} />
            <button>Attach</button>
          </form>
        </>
      )}
      {preview && <ScenePreview scene={scene} tags={draft.tags} index={index} />}
      {(preview || panel === "Scene") &&
        scene.references.map((ref, i) => (
          <div className="object-row" key={ref}>
            <button onClick={() => read(ref)}>{ref}</button>
            {!preview && i > 0 && (
              <button
                aria-label={"Move earlier " + ref}
                onClick={() => {
                  const references = [...scene.references];
                  references.splice(i, 1);
                  references.splice(i - 1, 0, ref);
                  edit({ references });
                }}
              >
                ↑
              </button>
            )}
            {!preview && (
              <button
                aria-label={"Remove " + ref}
                onClick={() => edit({ references: scene.references.filter((_, j) => i !== j) })}
              >
                ×
              </button>
            )}
          </div>
        ))}
    </>
  );
}
