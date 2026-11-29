"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { steps, type BlockId } from "@/data/content";
import { bayRects, type BayId } from "@/lib/bays";

// The building blocks as a living blueprint (DEC-032). On first view each block is
// traced from its row to its bay, the bay's hardware draws in as a hairline
// schematic, and finally your software switches on. Then it rests, and hovering,
// tapping or focusing a row re-traces that block. Server HTML is the finished state.

type Block = { id: BlockId; title: string; line: string };

const BLOCKS: Block[] = steps.slice(1, -1).map((step) => ({
  id: step.block as BlockId,
  title: step.title,
  line: `${step.body.split(". ")[0].replace(/\.$/, "")}.`,
}));

const rectPath = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const circlePath = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

// Abstract hardware, in the logo's 100-unit space. No model, count or capacity is implied.
const SCHEMATICS: Record<BlockId, string[]> = {
  gpu: [
    ...Array.from({ length: 8 }, (_, i) => `M${12 + i * 3.2} 13V45`),
    "M11 49H35",
    rectPath(17, 51, 12, 2.5),
  ],
  memory: Array.from({ length: 6 }, (_, i) => {
    const x = 51 + i * 6.6;
    return `${rectPath(x, 11, 4.6, 10.5)}M${x + 1} 23.5h2.6`;
  }),
  storage: [0, 1].flatMap((column) =>
    [0, 1].map((row) => {
      const x = 11 + column * 13.5;
      const y = 69 + row * 11;
      return `${rectPath(x, y, 11, 8.5)}${circlePath(x + 4, y + 4.25, 2.4)}`;
    }),
  ),
  network: [
    "M51 76H89",
    ...Array.from({ length: 6 }, (_, i) => {
      const x = 51 + i * 6.6;
      return `${rectPath(x, 83, 4.4, 4.4)}M${x + 2.2} 83V76`;
    }),
  ],
};

const CODE = [30, 22, 34, 16];
const SEQUENCE_STEP = 900;

type Phase = "final" | "armed" | "playing";

export function Blueprint() {
  const [phase, setPhase] = useState<Phase>("final");
  const [active, setActive] = useState<number | null>(null);
  const [visited, setVisited] = useState(BLOCKS.length);
  const [lit, setLit] = useState(true);
  const [traces, setTraces] = useState<string[]>([]);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const root = useRef<HTMLDivElement>(null);
  const diagram = useRef<SVGSVGElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);

  // Routes each trace like a board trace: out of the row, along the top or bottom
  // edge, down the gutter between bay columns, and into the bay.
  const measure = useCallback(() => {
    const container = root.current?.getBoundingClientRect();
    const plan = diagram.current?.getBoundingClientRect();
    if (!container || !plan) return;
    setSize({ width: container.width, height: container.height });
    setTraces(
      BLOCKS.map((block, i) => {
        const row = rows.current[i]?.getBoundingClientRect();
        if (!row) return "";
        const [bx, by, , bh] = bayRects[block.id as BayId];
        const sx = row.right - container.left + 14;
        const sy = row.top + row.height / 2 - container.top;
        const left = plan.left - container.left;
        const top = plan.top - container.top;
        const unit = plan.width / 100;
        const mx = sx + (left - sx) * 0.5;
        const ty = top + (by + bh / 2) * unit;
        const ex = left + bx * unit;
        if (bx < 20) return `M${sx} ${sy}H${mx}V${ty}H${ex}`;
        const edge = by + bh / 2 < 50 ? top + 1.5 * unit : top + 98.5 * unit;
        const gutter = left + 43 * unit;
        return `M${sx} ${sy}H${mx}V${edge}H${gutter}V${ty}H${ex}`;
      }),
    );
  }, []);

  useLayoutEffect(() => {
    measure();
    const resizer = new ResizeObserver(measure);
    if (root.current) resizer.observe(root.current);
    return () => resizer.disconnect();
  }, [measure]);

  useEffect(() => {
    const element = root.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers: number[] = [];
    let started = false;

    const play = () => {
      started = true;
      setPhase("playing");
      BLOCKS.forEach((_, i) =>
        timers.push(
          window.setTimeout(() => {
            setActive(i);
            setVisited(i + 1);
          }, 250 + i * SEQUENCE_STEP),
        ),
      );
      timers.push(
        window.setTimeout(() => {
          setActive(null);
          setLit(true);
        }, 250 + BLOCKS.length * SEQUENCE_STEP),
      );
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (started) return;
        if (entry.isIntersecting && entry.intersectionRatio > 0.35) {
          observer.disconnect();
          play();
        }
      },
      { threshold: [0, 0.35] },
    );

    // Arm the sequence: undraw everything before it comes into view.
    const arm = window.setTimeout(() => {
      setPhase("armed");
      setVisited(0);
      setLit(false);
      observer.observe(element);
    }, 0);

    return () => {
      window.clearTimeout(arm);
      timers.forEach((timer) => window.clearTimeout(timer));
      observer.disconnect();
    };
  }, []);

  const select = (index: number | null) => {
    if (phase === "armed") return;
    setActive(index);
  };

  return (
    <div ref={root} className="blueprint relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20" onPointerLeave={() => select(null)}>
      <ul className="border-t border-(--line)">
        {BLOCKS.map((block, i) => {
          const on = active === i;
          return (
            <li key={block.id} className="border-b border-(--line)">
              <button
                ref={(element) => {
                  rows.current[i] = element;
                }}
                type="button"
                aria-pressed={on}
                onPointerEnter={() => select(i)}
                onFocus={() => select(i)}
                onBlur={() => select(null)}
                onClick={() => select(on ? null : i)}
                data-on={on}
                className="bp-row grid w-full gap-1 py-4 text-left sm:grid-cols-[7rem_1fr] sm:gap-6"
              >
                <span className="label pt-1">{block.title}</span>
                <span className="bp-row-line">{block.line}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <figure className="mx-auto w-full max-w-[520px]">
        <svg ref={diagram} viewBox="0 0 100 100" aria-hidden="true" className="block h-auto w-full overflow-visible">
          {BLOCKS.map((block, i) => {
            const [x, y, w, h] = bayRects[block.id];
            const drawn = i < visited;
            return (
              <g
                key={block.id}
                className="bp-bay"
                data-drawn={drawn}
                data-on={active === i}
                onPointerEnter={() => select(i)}
              >
                <rect x={x} y={y} width={w} height={h} rx="0.6" className="bp-outline" />
                {SCHEMATICS[block.id]
                  .flatMap((d) => d.split(/(?=M)/))
                  .map((d, k) => (
                    <path key={k} d={d} pathLength={1} className="bp-draw" style={{ "--k": k } as React.CSSProperties} />
                  ))}
                <text x={x + 2.6} y={y + h - 2.6} className="bp-label">
                  {block.title.toUpperCase()}
                </text>
              </g>
            );
          })}
          <g className="bp-software" data-lit={lit}>
            <rect x="46" y="36" width="48" height="28" rx="0.6" className="bp-lit" />
            {CODE.map((width, i) => (
              <rect
                key={i}
                x="50.5"
                y={41 + i * 4.4}
                width={width}
                height="2"
                rx="0.6"
                className="bp-code"
                style={{ "--k": i } as React.CSSProperties}
              />
            ))}
            <text x="48.6" y="61.4" className="bp-label bp-label-lit">
              YOUR SOFTWARE
            </text>
          </g>
        </svg>
        <figcaption className="label mt-4 flex justify-between text-dust">
          <span>Hover or tap a block</span>
          <span>Illustrative</span>
        </figcaption>
      </figure>

      {size.width > 0 && (
        <svg
          aria-hidden="true"
          width={size.width}
          height={size.height}
          className="pointer-events-none absolute inset-0 hidden overflow-visible lg:block"
        >
          {traces.map((d, i) => (
            <g key={i} className="bp-trace" data-on={active === i}>
              <path d={d} pathLength={1} className="bp-trace-line" />
            </g>
          ))}
        </svg>
      )}
      {active !== null && traces[active] && (
        <span
          key={active}
          aria-hidden="true"
          className="bp-packet pointer-events-none absolute left-0 top-0 hidden lg:block"
          style={{ offsetPath: `path("${traces[active]}")` }}
        />
      )}
    </div>
  );
}
