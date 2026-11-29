"use client";

import { useEffect } from "react";
import { Bays } from "@/components/visuals/Bays";
import { useLitScene } from "@/components/visuals/useLitScene";
import { engineBays } from "@/lib/diagrams";
import { steps } from "@/data/content";

const finished = engineBays(steps.length - 1);

// The 3D lit grid on capable desktops; the finished drawing everywhere else,
// including reduced motion and no JavaScript.
export function HeroStage() {
  const { canvasRef, stageRef, sceneRef, status } = useLitScene("hero");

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
      if (event.clientY > box.bottom + 80) return sceneRef.current?.clearPointer();
      sceneRef.current?.setPointer(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        -(((event.clientY - box.top) / box.height) * 2 - 1),
      );
    };
    const onLeave = () => sceneRef.current?.clearPointer();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [status, sceneRef, stageRef]);

  return (
    <figure ref={stageRef} data-3d={status} className="lit-stage">
      <figcaption className="sr-only">
        The DECOM AI lit grid: GPU, memory, storage and network bays around your software, which is switched on.
      </figcaption>
      <div className="lit-fallback">
        <Bays bays={finished} className="mx-auto w-full max-w-[460px]" />
      </div>
      <canvas ref={canvasRef} aria-hidden="true" className="lit-canvas" />
    </figure>
  );
}
