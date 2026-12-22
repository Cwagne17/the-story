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
  onLoad,
  onPreview,
  returnToScene,
  children,
}: {
  file: Omit<FileState, "input">;
  input: FileState["input"];
  expanded: boolean;
  preview: boolean;
  toggle: () => void;
  dismiss: () => void;
  leave: () => void;
  onLoad: () => void;
  onPreview: () => void;
  returnToScene: () => void;
  children: ReactNode;
}) {
  const { draft } = file;
  return (
    <header className="studio-header">
      <div className="studio-start">
        <button aria-label="Return to atlas" onClick={leave}>
          <Icon name="back" />
        </button>
        <span className="atlas-wordmark">
          The Story <em>Studio</em>
        </span>
      </div>
      <div className="studio-actions">
        <button disabled={!file.canUndo || preview} aria-label="Undo" onClick={file.undo}>
          <Icon name="undo" />
        </button>
        <button aria-label="Return to scene view" onClick={returnToScene}>
          <Icon name="frame" />
        </button>
        <button onClick={onPreview} aria-label={preview ? "Edit" : "Preview"}>
          <Icon name={preview ? "edit" : "preview"} />
        </button>
        <button
          className="save-story"
          aria-label="Save"
          data-tip={file.cloud ? "Save to My Stories" : file.canSave ? "Save" : "Save JSON download"}
          disabled={file.busy}
          onClick={() => file.save()}
        >
          <Icon name="save" />
        </button>
        <span className="save-state" role="status" data-restored={file.restored || undefined}>
          {file.busy ? "Saving…" : file.restored ? "Draft restored" : file.dirty ? "Unsaved" : file.cloud ? "Synced" : ""}
        </span>
      </div>
      {children}
      <div className="studio-pop file">
        <input
          aria-label="Story title"
          onDoubleClick={(e) => e.currentTarget.select()}
          value={draft.title}
          placeholder="Untitled story"
          readOnly={preview}
          onChange={(e) => file.change({ ...draft, title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <button aria-expanded={expanded} aria-label="Story file" onClick={toggle}>
          <Icon name="down" />
        </button>
        {expanded && (
          <div className="studio-list">
            {file.signedIn && (
              <button disabled={file.busy} onClick={() => { dismiss(); void file.sync(true); }}>
                {file.cloud ? "Save as a new story" : "Save to My Stories"}
              </button>
            )}
            {file.cloud && (
              <button disabled={file.busy} onClick={() => { dismiss(); void file.saveLocal(); }}>Download JSON</button>
            )}
            <button
              disabled={file.busy}
              onClick={() => {
                if (file.replace(blankStory())) onLoad();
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
    </header>
  );
}
