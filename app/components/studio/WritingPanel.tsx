import { withoutReference } from "../../lib/scripture/selection";
import { Icon } from "./Icon";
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
          <div className="studio-pair">
            <label>
              Scene name
              <input
                value={scene.title}
                placeholder={"Scene " + (index + 1)}
                onChange={(e) => edit({ title: e.target.value })}
              />
            </label>
            <label>
              Tab name
              <input value={scene.tab} placeholder="Optional" onChange={(e) => edit({ tab: e.target.value })} />
            </label>
          </div>
          <label>
            Description
            <textarea
              className="scene-description"
              placeholder="Write your notes and cite sources here…"
              value={scene.body}
              onChange={(e) => edit({ body: e.target.value })}
            />
          </label>
          <form
            className="lookup"
            onSubmit={(e) => {
              e.preventDefault();
              attach(address);
            }}
          >
            <input aria-label="Scripture reference" value={address} onChange={(e) => setAddress(e.target.value)} />
            <button aria-label="Attach reference" title="Attach reference">
              <Icon name="plus" />
            </button>
          </form>
        </>
      )}
      {preview && <ScenePreview scene={scene} tags={draft.tags} index={index} />}
      <div className={preview ? "preview-links" : "reference-pills"}>
        {scene.references.map((ref, i) => (
          <div key={ref}>
            <button onClick={() => read(ref)}>{ref}</button>
            {!preview && (
              <button
                aria-label={"Remove " + ref}
                onClick={() =>
                  edit({
                    highlights: withoutReference(scene.highlights, ref),
                    references: scene.references.filter((_, j) => i !== j),
                  })
                }
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
