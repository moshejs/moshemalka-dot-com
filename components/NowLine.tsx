import { useEffect, useState } from "react";
import Link from "next/link";
import type { NowSnapshot } from "@/lib/stats";

/**
 * The hero's one line of live data: what is playing, linking to /now, where
 * the full Spotify and Oura bands live.
 *
 * Server-renders a plain "Now" link and swaps in the track after one fetch
 * (no polling here; /now polls). It is one fixed-height line either way, so
 * nothing below it moves.
 */
export function NowLine({ spotify }: { spotify: boolean }) {
  const [line, setLine] = useState<{ lead: string; track: string; live: boolean } | null>(null);

  useEffect(() => {
    if (!spotify) return;
    const ctl = new AbortController();
    const load = () => {
      fetch("/api/now", { signal: ctl.signal })
        .then((res) => (res.ok ? (res.json() as Promise<NowSnapshot>) : null))
        .then((snap) => {
          const s = snap?.spotify;
          if (!s) return;
          setLine({
            lead: s.kind === "playing" ? "Listening to" : "Last played",
            track: `${s.track}, ${s.artist}`,
            live: s.kind === "playing",
          });
        })
        .catch(() => {
          // The plain link stays.
        });
    };
    // After first paint settles: this line is a detail, not the page.
    // (Safari has no requestIdleCallback; a short timer does there.)
    const idle = "requestIdleCallback" in window;
    const id = idle ? window.requestIdleCallback(load, { timeout: 3000 }) : window.setTimeout(load, 600);
    return () => {
      ctl.abort();
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, [spotify]);

  return (
    <p className="c-nowline">
      <Link href="/now">
        <span className={`c-live${line?.live ? "" : " c-live--idle"}`} aria-hidden="true" />
        <span className="c-nowline__text">
          {line ? (
            <>
              {line.lead} <bdi className="c-nowline__track">{line.track}</bdi>
            </>
          ) : (
            "Now: my music and my year in numbers"
          )}
        </span>
        <span className="c-nowline__go" aria-hidden="true">
          →
        </span>
      </Link>
    </p>
  );
}
