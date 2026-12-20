import Markdown from "react-markdown";
import { useState } from "react";
import type { Scene } from "../../lib/studio/story";

function LinkedImage({ src, alt }: { src?: string | Blob; alt?: string }) {
  const [loaded, setLoaded] = useState(false);
  if (typeof src !== "string" || !src.startsWith("https://") || !URL.canParse(src)) return <span>{alt}</span>;
  // Do not contact an external image host just because someone opened a draft.
  if (!loaded) return <button onClick={() => setLoaded(true)}>Load image · {alt || new URL(src).hostname}</button>;
  return (
    <span>
      {/* eslint-disable-next-line @next/next/no-img-element -- local static editor previews arbitrary author-supplied URLs */}
      <img src={src} alt={alt || ""} referrerPolicy="no-referrer" />
      <a href={src} target="_blank" rel="noreferrer">
        {alt || "Image source"}
      </a>
    </span>
  );
}

export function ScenePreview({ scene, tags, index }: { scene: Scene; tags: string[]; index: number }) {
  return (
    <article>
      <small>{scene.chapter || tags.join(" · ")}</small>
      <h2>{scene.title || scene.tab || "Scene " + (index + 1)}</h2>
      <Markdown
        skipHtml
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
          img: ({ src, alt }) => <LinkedImage key={String(src)} src={src} alt={alt} />,
        }}
      >
        {scene.body}
      </Markdown>
      {!!scene.map.routes?.length && <small>Routes are schematic.</small>}
      {!!scene.map.regions?.length && <small>Region boundaries are approximate.</small>}
    </article>
  );
}
