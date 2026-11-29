"use client";

import { useEffect, useRef } from "react";

// The hero's floor plan: the logo's five-bay module tiled behind the content. It
// sweeps in once, then bays near the pointer brighten. The loop only runs while
// something is changing, and the grid is faintest under the headline.
const MODULE: [number, number, number, number][] = [
  [6, 6, 34, 52],
  [6, 64, 34, 30],
  [46, 6, 48, 24],
  [46, 36, 48, 28],
  [46, 70, 48, 24],
];
const RADIUS = 220;

type Bay = { x: number; y: number; w: number; h: number; cx: number; cy: number; base: number; delay: number; value: number };

export function HeroGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hoverable = window.matchMedia("(hover: hover)").matches;
    let bays: Bay[] = [];
    let width = 0;
    let height = 0;
    let pointer = { x: -1e4, y: -1e4 };
    let frame = 0;
    let visible = true;
    const start = performance.now();

    function layout() {
      const box = canvas!.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = box.width;
      height = box.height;
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);

      const size = Math.max(64, Math.min(96, width / 16));
      const columns = Math.ceil(width / size) + 1;
      const rows = Math.ceil(height / size) + 1;
      bays = [];
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          for (const [x, y, w, h] of MODULE) {
            const bx = column * size + (x / 100) * size;
            const by = row * size + (y / 100) * size;
            const bw = (w / 100) * size;
            const bh = (h / 100) * size;
            const across = Math.min(1, Math.max(0, bx / width));
            bays.push({
              x: bx,
              y: by,
              w: bw,
              h: bh,
              cx: bx + bw / 2,
              cy: by + bh / 2,
              base: 0.05 + 0.2 * across * across,
              delay: (column + row) * 45,
              value: 0,
            });
          }
        }
      }
    }

    function draw(now: number) {
      frame = 0;
      context!.clearRect(0, 0, width, height);
      context!.lineWidth = 1;
      let changing = false;
      for (const bay of bays) {
        const intro = still ? 1 : Math.min(1, Math.max(0, (now - start - bay.delay) / 600));
        if (intro < 1) changing = true;
        const distance = Math.hypot(bay.cx - pointer.x, bay.cy - pointer.y);
        const near = Math.max(0, 1 - distance / RADIUS);
        const target = (bay.base + near * near * 0.7) * intro;
        bay.value += (target - bay.value) * (still ? 1 : 0.16);
        if (Math.abs(target - bay.value) > 0.003) changing = true;
        if (bay.value < 0.01) continue;
        context!.strokeStyle = `rgba(163, 154, 144, ${bay.value.toFixed(3)})`;
        context!.beginPath();
        context!.roundRect(bay.x + 0.5, bay.y + 0.5, bay.w, bay.h, 2);
        context!.stroke();
      }
      if (changing && visible) schedule();
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const onPointer = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      schedule();
    };
    const onLeave = () => {
      pointer = { x: -1e4, y: -1e4 };
      schedule();
    };

    layout();
    schedule();
    const resizer = new ResizeObserver(() => {
      layout();
      schedule();
    });
    resizer.observe(canvas);
    const presence = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    presence.observe(canvas);
    if (hoverable && !still) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      presence.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
