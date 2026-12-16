import type { NowSnapshot } from "@/lib/stats";

let request: Promise<NowSnapshot | null> | null = null;

/** The homepage's one fetch of /api/now, shared by the hero line and the rooms. */
export function loadSnapshot(): Promise<NowSnapshot | null> {
  request ??= fetch("/api/now")
    .then((res) => (res.ok ? (res.json() as Promise<NowSnapshot>) : null))
    .catch(() => null)
    .then((snap) => {
      if (!snap) request = null; // a miss may be retried on the next visit
      return snap;
    });
  return request;
}
