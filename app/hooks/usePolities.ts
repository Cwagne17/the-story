import { useEffect, useMemo, useState } from "react";
import { politiesAt } from "../lib/atlas/history";
import type { Polity } from "../lib/atlas/types";

async function load<T>(file: string, signal: AbortSignal): Promise<T> {
  const response = await fetch("/data/cliopatria/" + file + ".json", { signal });
  if (!response.ok) throw new Error("Could not load historical regions");
  return response.json();
}

export function usePolities(year?: number) {
  const [index, setIndex] = useState<number[]>();
  const [chunk, setChunk] = useState<{ start: number; rows: Polity[] }>();
  const [failure, setFailure] = useState<number | "index">();
  const enabled = year !== undefined;
  const start = enabled ? index?.findLast(value => value <= year) : undefined;
  const failed = failure !== undefined && failure === (start ?? "index");
  useEffect(() => {
    if (!enabled || failed || (index && start === chunk?.start)) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function request() {
      try {
        if (start === undefined) setIndex(await load<number[]>("index", signal));
        else {
          const rows = await load<Polity[]>(String(start), signal);
          if (!signal.aborted) setChunk({ start, rows });
        }
      } catch {
        if (!signal.aborted) setFailure(start ?? "index");
      }
    }
    const timer = setTimeout(request, index ? 90 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [enabled, index, start, chunk, failed]);
  const rows = useMemo(() => year && chunk && chunk.start === start ? politiesAt(chunk.rows, year) : [],
    [year, chunk, start]);
  return { rows, failed, retry: () => setFailure(undefined), loading: enabled && !failed && (!chunk || chunk.start !== start) };
}
