"use client";

import { useEffect, useRef, useState } from "react";
import type { LitScene, LitVariant } from "@/lib/lit-scene";

export type StageStatus = "pending" | "on" | "off";

type SceneHandle = {
  resize(width: number, height: number): void;
  setVisible(visible: boolean): void;
  dispose(): void;
};

// WebGL is an enhancement. Small screens, reduced motion, Save-Data and low-memory
// devices never download it, and they get the finished drawing instead (DEC-030).
const ELIGIBLE = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

let probe: Promise<boolean> | undefined;

/** Resolves once per page: true only for hardware-accelerated WebGL2. */
function canRunWebGL() {
  const { connection, deviceMemory } = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (connection?.saveData) return Promise.resolve(false);
  if (deviceMemory !== undefined && deviceMemory < 4) return Promise.resolve(false);
  if (typeof OffscreenCanvas === "undefined" || typeof Worker === "undefined") return Promise.resolve(false);

  probe ??= new Promise<boolean>((resolve) => {
    try {
      const worker = new Worker("/webgl-probe.js");
      const done = (result: boolean) => {
        worker.terminate();
        resolve(result);
      };
      worker.onmessage = (event: MessageEvent<boolean>) => done(event.data === true);
      worker.onerror = () => done(false);
      setTimeout(() => done(false), 4000);
    } catch {
      resolve(false);
    }
  });
  return probe;
}

/**
 * Starts a WebGL scene near the viewport, once the browser is idle, only where it
 * can run well. `load` must be stable for a given `key`.
 */
export function useSceneStage<T extends SceneHandle>(
  load: (canvas: HTMLCanvasElement, onContextLost: () => void) => Promise<T>,
  key: string,
  startMargin = "0px",
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<T | null>(null);
  const loadRef = useRef(load);
  const [status, setStatus] = useState<StageStatus>("pending");

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const query = window.matchMedia(ELIGIBLE);
    let cancelled = false;
    let starting = false;
    let idle = 0;
    let scene: T | null = null;
    let resizer: ResizeObserver | undefined;

    const stop = (next: StageStatus) => {
      resizer?.disconnect();
      scene?.dispose();
      scene = null;
      sceneRef.current = null;
      starting = false;
      setStatus(next);
    };

    async function start() {
      if (starting || scene || cancelled || !canvas || !stage) return;
      starting = true;
      try {
        const created = await loadRef.current(canvas, () => stop("off"));
        if (cancelled) {
          created.dispose();
          return;
        }
        scene = created;
        sceneRef.current = created;
        resizer = new ResizeObserver(() => {
          const box = canvas.getBoundingClientRect();
          created.resize(box.width, box.height);
        });
        resizer.observe(canvas);
        setStatus("on");
      } catch {
        stop("off");
      }
    }

    // Starts near the viewport and only once the browser has gone idle, so the
    // heavy chunk can never compete with first paint.
    const visibility = new IntersectionObserver(
      ([entry]) => {
        sceneRef.current?.setVisible(entry.isIntersecting);
        if (!entry.isIntersecting || !query.matches) return;
        // Older Safari has no requestIdleCallback.
        const defer = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 200));
        idle = defer(() => void start(), { timeout: 1200 });
      },
      { rootMargin: startMargin },
    );

    const decide = () => {
      if (!query.matches) return stop("off");
      void canRunWebGL().then((ok) => {
        if (cancelled) return;
        if (ok && query.matches) visibility.observe(stage);
        else stop("off");
      });
    };
    const onChange = () => {
      if (query.matches) decide();
      else stop("off");
    };

    // Deferred so the first client render matches the server's HTML exactly.
    const timer = window.setTimeout(decide, 0);
    query.addEventListener("change", onChange);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.cancelIdleCallback?.(idle);
      query.removeEventListener("change", onChange);
      visibility.disconnect();
      resizer?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [key, startMargin]);

  return { canvasRef, stageRef, sceneRef, status };
}

const loadLit = (variant: LitVariant) => (canvas: HTMLCanvasElement, onContextLost: () => void) =>
  import("@/lib/lit-scene").then(({ createLitScene }) => createLitScene(canvas, variant, onContextLost));

export function useLitScene(variant: LitVariant, startMargin = "0px") {
  return useSceneStage<LitScene>(loadLit(variant), variant, startMargin);
}
