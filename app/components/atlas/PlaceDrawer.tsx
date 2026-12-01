"use client";

import { useState } from "react";
import { ResponsiveSheet } from "./ResponsiveSheet";
import { scriptureBook, scriptureName } from "../../lib/atlas/scripture";
import type { BiblicalPlace, PlaceDetail, ScriptureReference } from "../../lib/atlas/types";

function coordinate(value: number, positive: string, negative: string) {
  return `${Math.abs(value).toFixed(3)}° ${value >= 0 ? positive : negative}`;
}

function locationQualification(value: string) {
  return { point: "Mapped point", "representative point": "Representative point", center: "Approximate center", settlement: "Within the settlement" }[value] ?? value;
}

type ReadReference = (reference: string, trigger: HTMLButtonElement) => void;

function ReferenceList({ verses, onRead }: { verses: ScriptureReference[]; onRead: ReadReference }) {
  return (
    <ul className="reference-list">
      {verses.map((verse) => {
        const passage = scriptureName(verse);
        return <li key={verse.osis}><button type="button" onClick={(event) => onRead(verse.osis, event.currentTarget)}>
          {passage}
        </button></li>;
      })}
    </ul>
  );
}

function ReferenceGroups({ verses, onRead }: { verses: ScriptureReference[]; onRead: ReadReference }) {
  const [expanded, setExpanded] = useState(false);
  const preview = verses.slice(0, 6);
  if (!expanded) {
    return <>
      <ReferenceList verses={preview} onRead={onRead} />
      {verses.length > preview.length && <button type="button" className="place-drawer__action" onClick={() => setExpanded(true)}>
        View all {verses.length} references
      </button>}
    </>;
  }

  const groups = new Map<string, ScriptureReference[]>();
  for (const verse of verses) {
    const book = scriptureBook(verse);
    const group = groups.get(book);
    if (group) group.push(verse);
    else groups.set(book, [verse]);
  }
  return <div className="reference-groups">
    {[...groups].map(([book, references], index) => (
      <details key={book} className="reference-group" open={index === 0}>
        <summary className="reference-group__toggle">{book} · {references.length}</summary>
        <ReferenceList verses={references} onRead={onRead} />
      </details>
    ))}
  </div>;
}

function PlacePhoto({ image }: { image: NonNullable<PlaceDetail["identification"]["image"]> }) {
  const [url, setUrl] = useState<string | null>(image.url);
  if (!url) return null;
  return (
    <figure className="place-drawer__image">
      {/* The supplied Wikimedia derivative already has an appropriate size. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={image.alt} onError={() => setUrl(url === image.url ? image.originalUrl ?? null : null)} />
      <figcaption>
        {image.creditUrl ? <a href={image.creditUrl} target="_blank" rel="noreferrer">{image.credit}</a> : image.credit} · {image.license}
      </figcaption>
    </figure>
  );
}

export function PlaceDrawer({ place, detail, detailStatus, mobile, onRead, onClose, focusOnOpen, proposed }: {
  place: BiblicalPlace | null;
  detail: PlaceDetail | null;
  detailStatus: "idle" | "loading" | "ready" | "missing" | "error";
  mobile: boolean;
  onRead: ReadReference;
  onClose: () => void;
  focusOnOpen?: boolean;
  proposed?: boolean;
}) {

  if (!place) return null;
  const referenceCount = place.verseCount === 1 ? "1 Scripture reference" : `${place.verseCount} Scripture references`;
  const identification = detail?.identification;
  const modern = identification?.modernLocation?.name ?? place.modernName;
  const qualification = identification?.locationQualification ?? place.identification.coordinateType;

  return (
    <ResponsiveSheet mobile={mobile} className="place-drawer" labelId="place-heading" onClose={onClose} focusOnOpen={focusOnOpen} header={<>
      <p className="eyebrow">{place.primaryType ?? "Biblical place"}</p>
      <h2 id="place-heading">{place.name}</h2>
      {modern && <p className="place-drawer__summary">
        {qualification === "representative point" ? "Map reference point"
          : proposed || identification?.hasMultipleIdentifications ? "Proposed location"
          : identification ? "Present-day location" : "Mapped location"} · {modern}
      </p>}
      <p className="place-drawer__coordinates">
        {coordinate(place.latitude, "N", "S")} · {coordinate(place.longitude, "E", "W")}
        {qualification && ` · ${locationQualification(qualification)}`}
      </p>
      </>}>
      {identification?.image && <PlacePhoto key={identification.image.url} image={identification.image} />}
      {detailStatus === "loading" && <p className="place-drawer__loading" role="status">Loading place details…</p>}
      {detailStatus === "error" && <p className="place-drawer__loading" role="status">Place details could not load.</p>}
      {detailStatus === "missing" && <p className="place-drawer__loading">No additional place details are available.</p>}
      <section className="place-drawer__section">
        <h3>{referenceCount}</h3>
        {detail?.verses.length ? <ReferenceGroups verses={detail.verses} onRead={onRead} />
          : place.firstReference ? <ReferenceList verses={[place.firstReference]} onRead={onRead} />
          : <p>No Scripture references are listed for this location.</p>}
      </section>
    </ResponsiveSheet>
  );
}
