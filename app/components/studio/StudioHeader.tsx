import type { ReactNode } from "react";
import type { useStoryFile } from "../../hooks/useStoryFile";
import { blankStory } from "../../lib/studio/story";
import { Icon } from "./Icon";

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
  children,
  tools,
}: {
  file: Omit<FileState, "input">;
  input: FileState["input"];
  expanded: boolean;
  preview: boolean;
  toggle: () => void;
  dismiss: () => void;
  leave: () => void;
  open: (target: "Story") => void;
  onLoad: () => void;
  onPreview: () => void;
  children: ReactNode;
  tools: ReactNode;
}) {
  const { draft } = file;
  const title = draft.tab || draft.title || "Untitled story";
  return (
    <header className="studio-header">
      <div className="studio-start">
        <button aria-label="Return to atlas" title="Return to atlas" onClick={leave}>
          <Icon name="back" />
        </button>
        <span className="atlas-wordmark">
          The Story <em>Studio</em>
        </span>
        <button disabled={!file.canUndo || preview} aria-label="Undo" title="Undo" onClick={file.undo}>
          <Icon name="undo" />
        </button>
      </div>
      <div className="studio-actions">
        <button onClick={onPreview} aria-label={preview ? "Edit" : "Preview"} title={preview ? "Edit" : "Preview"}>
          <Icon name={preview ? "edit" : "preview"} />
          <span>{preview ? "Edit" : "Preview"}</span>
        </button>
        <button
          className="save-story"
          aria-label="Save"
          title={file.canSave ? "Save" : "Save JSON download"}
          disabled={file.busy}
          onClick={() => file.save()}
        >
          <Icon name="save" />
          <span>Save</span>
        </button>
        <span className="save-state" role="status">
          {file.busy ? "Saving…" : file.dirty ? "Unsaved" : ""}
        </span>
      </div>
      {children}
      <div className="studio-pop file">
        <button aria-expanded={expanded} aria-label="Story file" title={title} onClick={toggle}>
          <span>{title}</span>
          <Icon name="down" />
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
                dismiss();
                if (await file.open()) onLoad();
              }}
            >
              Open JSON…
            </button>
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
      {tools}
    </header>
  );
}
