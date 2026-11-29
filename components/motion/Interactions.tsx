"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Pointer and scroll niceties for the whole site, re-bound on each page:
// - [data-magnetic] elements lean a few pixels toward the pointer
// - [data-tilt] cards tilt in 3D under the pointer
// - the header slides away while scrolling down, and returns on the way up
// All of it is skipped with reduced motion; the first two need a hover pointer.
export function Interactions() {
  const pathname = usePathname();

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) return;
    const hoverable = window.matchMedia("(hover: hover)").matches;
    const cleanups: (() => void)[] = [];

    const bind = (element: HTMLElement, onMove: (x: number, y: number) => void, onLeave: () => void) => {
      const move = (event: PointerEvent) => {
        const box = element.getBoundingClientRect();
        onMove((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
      };
      element.addEventListener("pointermove", move);
      element.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        element.removeEventListener("pointermove", move);
        element.removeEventListener("pointerleave", onLeave);
      });
    };

    if (hoverable) {
      document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((element) =>
        bind(
          element,
          (x, y) => {
            element.style.setProperty("--mx", `${(x * 10).toFixed(2)}px`);
            element.style.setProperty("--my", `${(y * 8).toFixed(2)}px`);
          },
          () => {
            element.style.removeProperty("--mx");
            element.style.removeProperty("--my");
          },
        ),
      );
      document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((element) =>
        bind(
          element,
          (x, y) => {
            element.style.setProperty("--ry", `${(x * 7).toFixed(2)}deg`);
            element.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
          },
          () => {
            element.style.removeProperty("--ry");
            element.style.removeProperty("--rx");
          },
        ),
      );
    }

    const header = document.querySelector<HTMLElement>(".site-header");
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        if (header) header.dataset.hidden = String(y > 480 && y > last + 2);
        if (header && y < last - 2) header.dataset.hidden = "false";
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanups.push(() => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      if (header) header.dataset.hidden = "false";
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [pathname]);

  return null;
}
