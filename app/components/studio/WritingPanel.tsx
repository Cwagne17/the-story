import type { Draft, Scene } from "../../lib/studio/story";
import { ScenePreview } from "./ScenePreview";

export function WritingPanel({
  panel,
  draft,
  index,
  edit,
  attach,
  read,
  address,
  setAddress,
}: {
  panel: "Scene" | "Preview";
  draft: Draft;
  index: number;
  edit: (patch: Partial<Scene>) => void;
  attach: (value: string) => void;
  read: (value: string) => void;
  address: string;
  setAddress: (value: string) => void;
}) {
  const scene = draft.scenes[index];
  const preview = panel === "Preview";
  return (
    <>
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
      {scene.references.map((ref, i) => (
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
