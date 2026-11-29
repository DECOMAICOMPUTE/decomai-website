"use client";

import { useCallback, useEffect } from "react";
import { GpuDrawing } from "@/components/visuals/GpuDrawing";
import { useSceneStage } from "@/components/visuals/useLitScene";
import type { GpuScene } from "@/lib/gpu-scene";

// The pricing hero's graphics card: 3D on capable desktops, the drawing elsewhere.
export function GpuStage() {
  const load = useCallback(
    (canvas: HTMLCanvasElement, lost: () => void) =>
      import("@/lib/gpu-scene").then(({ createGpuScene }) => createGpuScene(canvas, lost)),
    [],
  );
  const { canvasRef, stageRef, sceneRef, status } = useSceneStage<GpuScene>(load, "gpu");

  useEffect(() => {
    const stage = stageRef.current;
    if (status !== "on" || !stage) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        sceneRef.current?.setDrift(Math.min(1, window.scrollY / window.innerHeight));
      });
    };
    const onPointer = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      sceneRef.current?.setPointer(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        -(((event.clientY - box.top) / box.height) * 2 - 1),
      );
    };
    const onLeave = () => sceneRef.current?.clearPointer();
    window.addEventListener("scroll", onScroll, { passive: true });
    stage.addEventListener("pointermove", onPointer);
    stage.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      stage.removeEventListener("pointermove", onPointer);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, [status, sceneRef, stageRef]);

  return (
    <figure ref={stageRef} data-3d={status} className="lit-stage">
      <div className="lit-fallback px-2">
        <GpuDrawing />
      </div>
      <canvas ref={canvasRef} aria-hidden="true" className="ex-canvas absolute inset-[-14%_-10%] h-[128%] w-[120%]" />
      <figcaption className="label mt-3 text-right text-(--muted)">Illustrative</figcaption>
    </figure>
  );
}
