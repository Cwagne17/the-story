"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useRef } from "react";
import { useAtlasMap, type AtlasMapOptions } from "../../hooks/useAtlasMap";

export function AtlasMap(props: AtlasMapOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  useAtlasMap({ containerRef, ...props });
  return (
    <div
      ref={containerRef}
      className="atlas-map"
      aria-label="Interactive map of the biblical world"
    />
  );
}
