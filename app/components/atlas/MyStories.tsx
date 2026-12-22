import { useEffect, useState } from "react";
import { configured, deleteStory, listStories, openStory, signIn } from "../../lib/library/client";
import type { CloudStory, StoryInfo } from "../../lib/library/contract";

export function MyStories({ signedIn, open, query }: { query: string; signedIn: boolean; open: (story: CloudStory) => void }) {
  const [items, setItems] = useState<StoryInfo[]>([]);
  const [cursor, setCursor] = useState<Parameters<typeof listStories>[0]>();
  const [busy, setBusy] = useState(signedIn);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    listStories().then(result => {
      if (active) {
        setItems(result.items);
        setCursor(result.cursor);
      }
    }).catch(() => {
      if (active) setMessage("Could not load My Stories. Check your connection or sign in again.");
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [signedIn]);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch { setMessage("Could not complete that action. Reopen your library and try again."); }
    finally { setBusy(false); }
  }
  if (!signedIn) return <div className="library-empty">
    <p>Sign in to keep your stories private and open them on another device. You can always work locally in Studio.</p>
    {configured ? <button onClick={() => run(signIn)}>Sign in</button> : <p>Sign-in isn’t configured on this site yet.</p>}
    {message && <p role="alert">{message}</p>}
  </div>;
  const filtered = items.filter(item => item.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    {busy && <p role="status">Loading…</p>}
    {message && <p role="alert">{message}</p>}
    {!busy && !items.length && !message && <p>In Studio, open the story menu and choose Save to My Stories.</p>}
    <ol className="story-list">
      {!!items.length && !filtered.length && <li>No matching stories on this page.</li>}
      {filtered.map(item => <li className="library-row" key={item.id}>
        <button disabled={busy} onClick={() => run(async () => open(await openStory(item.id)))}>
          <span>{item.title}</span>
          <small>{item.scenes} {item.scenes === 1 ? "scene" : "scenes"} · {new Date(item.updated).toLocaleDateString()}</small>
        </button>
        <button disabled={busy} aria-label={"Delete " + item.title} onClick={() => {
          if (confirm("Permanently delete “" + item.title + "” from My Stories?")) void run(async () => {
            await deleteStory(item);
            setItems(items.filter(row => row.id !== item.id));
          });
        }}>Delete</button>
      </li>)}
    </ol>
    {cursor && <button disabled={busy} onClick={() => run(async () => {
      const result = await listStories(cursor);
      setItems([...items, ...result.items]);
      setCursor(result.cursor);
    })}>Load more</button>}
  </>;
}
