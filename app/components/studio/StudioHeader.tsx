import type { useStoryFile } from "../../hooks/useStoryFile";
import { STORIES } from "../../lib/atlas/stories";
import { blankStory, copyStory } from "../../lib/studio/story";
type FileState = ReturnType<typeof useStoryFile>;
export function StudioHeader({
  file,
  input,
  expanded,
  preview,
  toggle,
  dismiss,
  leave,
  open,
  onLoad,
  onPreview,
}: {
  file: Omit<FileState, "input">;
  input: FileState["input"];
  expanded: boolean;
  preview: boolean;
  toggle: () => void;
  dismiss: () => void;
  leave: () => void;
  open: (target: "Story") => void;
  onLoad: (id?: string) => void;
  onPreview: () => void;
}) {
  const { draft } = file;
  return (
    <header className="studio-header">
      <button className="atlas-wordmark" aria-label="Return to atlas" onClick={leave}>
        The Story <em>Studio</em>
      </button>
      <div className="studio-pop file">
        <button aria-expanded={expanded} aria-label="Story file" onClick={toggle}>
          {draft.tab || draft.title || "Untitled story"} ▾
        </button>
        {expanded && (
          <div className="studio-list">
            <button onClick={() => open("Story")}>Story details</button>
            <button
              disabled={file.busy}
              onClick={() => {
                if (file.replace(blankStory())) open("Story");
              }}
            >
              New story
            </button>
            <button
              disabled={file.busy}
              onClick={async () => {
                if (await file.open()) onLoad();
              }}
            >
              Open JSON…
            </button>
            <button
              onClick={() => {
                void file.save(true);
                dismiss();
              }}
            >
              Export JSON
            </button>
            <span>Built-in stories · edit a copy</span>
            {STORIES.map((s) => (
              <button
                key={s.id}
                disabled={file.busy}
                onClick={() => {
                  const next = copyStory(s);
                  if (file.replace(next)) {
                    onLoad(next.scenes[0].id);
                  }
                }}
              >
                {s.title}
              </button>
            ))}
            <button onClick={leave}>Return to atlas</button>
          </div>
        )}
      </div>
      <input
        hidden
        type="file"
        accept=".json,application/json"
        ref={input}
        onChange={async (e) => {
          const source = e.target.files?.[0];
          e.target.value = "";
          if (source && (await file.read(source))) onLoad();
        }}
      />
      <div className="studio-actions">
        <button onClick={onPreview}>{preview ? "Edit" : "Preview"}</button>
        <button className="primary" disabled={file.busy} onClick={() => file.save()}>
          {file.canSave ? "Save" : "Export"}
        </button>
      </div>
    </header>
  );
}
