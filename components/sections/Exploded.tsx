"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Decode } from "@/components/motion/Decode";
import { Container } from "@/components/layout/Container";
import { TextLink } from "@/components/ui/Button";
import { Bays } from "@/components/visuals/Bays";
import { useSceneStage } from "@/components/visuals/useLitScene";
import { steps } from "@/data/content";
import { engineBays } from "@/lib/diagrams";
import type { Callout, ExplodedScene } from "@/lib/exploded-scene";

// The home page's building blocks as an exploded technical drawing (DEC-033), for
// 1024px and wider. A tall section holds a sticky stage; scroll position, at native
// speed, takes the machine apart, focuses each block, and closes it again.

const ITEMS = [
  ...steps.slice(1, -1).map((step) => ({ title: step.title, line: `${step.body.split(". ")[0].replace(/\.$/, "")}.` })),
  { title: "Your software", line: "Switched on once the blocks fit." },
];
const FOCUS_START = 0.38;
const FOCUS_STEP = 0.115;

function focusAt(progress: number) {
  if (progress >= 0.86) return 4;
  if (progress < FOCUS_START) return -1;
  return Math.min(3, Math.floor((progress - FOCUS_START) / FOCUS_STEP));
}

export function Exploded() {
  const [focus, setFocus] = useState(-1);
  const wrapper = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const leaders = useRef<(SVGPathElement | null)[]>([]);
  const dots = useRef<(SVGRectElement | null)[]>([]);

  // Positions the callouts each frame: outside the drawing, left or right of their
  // part, spread so they never overlap, joined by an elbowed leader line.
  const onFrame = useCallback((callouts: Callout[]) => {
    const stage = labels.current[0]?.offsetParent as HTMLElement | null;
    if (!stage) return;
    const width = stage.clientWidth;
    const placed = callouts.map((callout, i) => ({ ...callout, i, left: callout.x < width / 2, ly: callout.y - 46 }));
    for (const side of [true, false]) {
      const column = placed.filter((item) => item.left === side).sort((a, b) => a.ly - b.ly);
      for (let k = 1; k < column.length; k++) column[k].ly = Math.max(column[k].ly, column[k - 1].ly + 40);
    }
    for (const item of placed) {
      const label = labels.current[item.i];
      const leader = leaders.current[item.i];
      const dot = dots.current[item.i];
      if (!label || !leader || !dot) continue;
      const lx = item.left ? 0 : width;
      const elbow = item.left ? item.x - 28 : item.x + 28;
      label.style.transform = `translate(${item.left ? 0 : "-100%"}, ${item.ly - 10}px) translateX(${lx}px)`;
      label.style.opacity = String(item.visible);
      label.dataset.active = String(item.active);
      const end = item.left ? label.offsetWidth + 10 : width - label.offsetWidth - 10;
      leader.setAttribute("d", `M${item.x} ${item.y}L${elbow} ${item.ly}H${end}`);
      leader.style.opacity = String(item.visible);
      leader.dataset.active = String(item.active);
      dot.setAttribute("x", String(item.x - 2.5));
      dot.setAttribute("y", String(item.y - 2.5));
      dot.style.opacity = String(item.visible);
    }
  }, []);

  const load = useCallback(
    (canvas: HTMLCanvasElement, lost: () => void) =>
      import("@/lib/exploded-scene").then(({ createExplodedScene }) => createExplodedScene(canvas, onFrame, lost)),
    [onFrame],
  );
  const { canvasRef, stageRef, sceneRef, status } = useSceneStage<ExplodedScene>(load, "exploded", "200px 0px");

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      const progress = Math.min(1, Math.max(0, -box.top / travel));
      sceneRef.current?.setProgress(progress);
      setFocus(focusAt(progress));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const presence = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      } else window.removeEventListener("scroll", onScroll);
    });
    presence.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      presence.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [sceneRef, status]);

  // Rows jump to the moment their block is in focus.
  function jump(index: number) {
    const element = wrapper.current;
    if (!element) return;
    const progress = index === 4 ? 0.99 : FOCUS_START + (index + 0.5) * FOCUS_STEP;
    const top = element.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + progress * (element.offsetHeight - window.innerHeight), behavior: "smooth" });
  }

  return (
    <section className="tone-carbon">
      <div ref={wrapper} className="relative h-[360vh]">
        <Container className="sticky top-0 grid h-screen grid-cols-[0.82fr_1.18fr] items-center gap-12 pt-[72px]">
          <div>
            <p className="label mb-5 text-dust">
              <Decode text="Building blocks" />
            </p>
            <h2 className="t-h2 max-w-[18ch]">Every workload comes apart the same way.</h2>
            <p className="mt-5 max-w-[44ch] text-lead text-dust [@media(max-height:860px)]:hidden">
              Four blocks decide which machine a workload needs. Size each one, then switch on your own software.
            </p>
            <ol className="mt-9 border-t border-(--line) [@media(max-height:860px)]:mt-7">
              {ITEMS.map((item, i) => (
                <li key={item.title} className="border-b border-(--line)">
                  <button
                    type="button"
                    onClick={() => jump(i)}
                    aria-current={focus === i ? "step" : undefined}
                    data-on={focus === i}
                    className="bp-row grid w-full grid-cols-[2.5rem_7rem_1fr] items-baseline py-3.5 text-left [@media(max-height:860px)]:py-2.5"
                  >
                    <span className="label tabular text-dust">{String(i + 1).padStart(2, "0")}</span>
                    <span className="label">{item.title}</span>
                    <span className="bp-row-line text-[0.9375rem]">{item.line}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="mt-8">
              <TextLink href="/platform">Explore the platform</TextLink>
            </p>
          </div>

          <figure ref={stageRef} data-3d={status} className="lit-stage relative h-[min(78vh,720px)]">
            <div className="lit-fallback grid h-full place-items-center">
              <Bays bays={engineBays(focus < 0 ? 5 : focus + 1)} className="w-full max-w-[460px]" />
            </div>
            <canvas ref={canvasRef} aria-hidden="true" className="ex-canvas absolute inset-0 h-full w-full" />
            <svg aria-hidden="true" className="ex-overlay pointer-events-none absolute inset-0 h-full w-full overflow-visible">
              {ITEMS.map((item, i) => (
                <g key={item.title}>
                  <path
                    ref={(element) => {
                      leaders.current[i] = element;
                    }}
                    className="ex-leader"
                  />
                  <rect
                    ref={(element) => {
                      dots.current[i] = element;
                    }}
                    width="5"
                    height="5"
                    className="ex-dot"
                  />
                </g>
              ))}
            </svg>
            {ITEMS.map((item, i) => (
              <span
                key={item.title}
                ref={(element) => {
                  labels.current[i] = element;
                }}
                aria-hidden="true"
                className="ex-callout label pointer-events-none absolute left-0 top-0"
              >
                <span className="tabular text-dust">{String(i + 1).padStart(2, "0")}</span> {item.title}
              </span>
            ))}
            <figcaption className="label absolute bottom-0 right-0 text-dust">Illustrative</figcaption>
          </figure>
        </Container>
      </div>
    </section>
  );
}
