"use client";

import { useEffect, useRef, useState } from "react";

type State = "final" | "armed" | "play";

// Plays a CSS-timed scene once when it comes into view, with a Replay button.
// Server HTML, reduced motion and no JavaScript all show the finished frame.
export function Replayable({ label, children }: { label: string; children: React.ReactNode }) {
  const [state, setState] = useState<State>("final");
  const [run, setRun] = useState(0);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setState("play");
      },
      { threshold: 0.45 },
    );
    const arm = window.setTimeout(() => {
      setState("armed");
      observer.observe(element);
    }, 0);
    return () => {
      window.clearTimeout(arm);
      observer.disconnect();
    };
  }, []);

  function replay() {
    setRun((value) => value + 1);
    setState("play");
  }

  return (
    <figure ref={root} className="wl" data-state={state}>
      <div key={run}>{children}</div>
      <figcaption className="mt-4 flex items-center justify-between gap-4">
        <span className="label text-(--muted)">{label}</span>
        <span className="flex items-center gap-5">
          {state !== "final" && (
            <button type="button" onClick={replay} className="label wl-replay min-h-11 text-(--fg)">
              Replay
            </button>
          )}
          <span className="label text-(--muted)">Illustrative</span>
        </span>
      </figcaption>
    </figure>
  );
}
