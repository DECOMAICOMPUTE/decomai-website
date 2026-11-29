"use client";

import { useEffect, useRef, useState } from "react";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Bays } from "@/components/visuals/Bays";
import { useLitScene } from "@/components/visuals/useLitScene";
import { steps } from "@/data/content";
import { engineBays } from "@/lib/diagrams";

// The Decomposition Engine (docs/DECISIONS.md, DEC-006, DEC-026, DEC-030). The step in the
// middle of the screen, or one picked by click, tap or keyboard, sets the diagram.
// Scrolling stays native, and every step is real text.
export function Engine() {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const { canvasRef, stageRef, sceneRef, status } = useLitScene("engine", "100% 0px");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(items.current.indexOf(entry.target as HTMLLIElement));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const item of items.current) if (item) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  // On capable desktops the 3D grid follows scroll position continuously, at native
  // scroll speed. Layout is read only while the section is on screen.
  useEffect(() => {
    if (status !== "on") return;
    const list = items.current.filter((item) => item !== null);
    const section = list[0]?.closest("section");
    if (!section) return;
    const last = list.length - 1;

    let frame = 0;
    const update = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      const centers = list.map((item) => {
        const box = item.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      let progress = 0;
      if (middle >= centers[last]) progress = last;
      else if (middle > centers[0]) {
        const next = centers.findIndex((center) => center > middle);
        progress = next - 1 + (middle - centers[next - 1]) / (centers[next] - centers[next - 1]);
      }
      sceneRef.current?.setProgress(progress);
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
    presence.observe(section);
    return () => {
      cancelAnimationFrame(frame);
      presence.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [status, sceneRef]);

  function select(index: number) {
    setActive(index);
    items.current[index]?.scrollIntoView({ block: "center" });
  }

  return (
    <Section id="blocks" tone="carbon">
      <SectionHeading
        label="Building blocks"
        title="Every workload comes apart the same way."
        intro="Scroll through one workload as it splits into the four blocks that decide its machine, then comes back together with your software switched on."
      />

      <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div className="hidden lg:block">
          <figure ref={stageRef} data-3d={status} className="lit-stage lit-stage-engine sticky top-[calc(50vh-280px)]">
            <div className="lit-fallback">
              <Bays bays={engineBays(active)} whole={active === 0} wholeLabel="Your workload" className="w-full max-w-[520px]" />
            </div>
            <canvas ref={canvasRef} aria-hidden="true" className="lit-canvas" />
            <figcaption className="label mt-2 flex max-w-[520px] justify-between px-[6%] text-dust">
              <span className="tabular">
                Step {active + 1} of {steps.length}
              </span>
              <span>Illustrative</span>
            </figcaption>
          </figure>
        </div>

        <ol>
          {steps.map((step, i) => {
            const current = active === i;
            return (
              <li
                key={step.title}
                ref={(el) => {
                  items.current[i] = el;
                }}
                aria-current={current ? "step" : undefined}
                className="border-t border-(--line) py-9 lg:flex lg:min-h-[62vh] lg:flex-col lg:justify-center lg:py-0"
              >
                <p className="label tabular text-dust">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="t-h3 mt-2">
                  <button
                    type="button"
                    onClick={() => select(i)}
                    onFocus={(event) => event.currentTarget.matches(":focus-visible") && select(i)}
                    className={`min-h-11 text-left transition-colors duration-200 ${current ? "text-paper" : "text-paper lg:text-dust"}`}
                  >
                    {step.title}
                  </button>
                </h3>
                <p className={`mt-1 max-w-[44ch] transition-colors duration-200 ${current ? "text-paper" : "text-dust"}`}>
                  {step.body}
                </p>
                <div data-reveal className="mt-7 lg:hidden">
                  <Bays bays={engineBays(i)} whole={i === 0} wholeLabel="Your workload" className="w-full max-w-[340px]" />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}
