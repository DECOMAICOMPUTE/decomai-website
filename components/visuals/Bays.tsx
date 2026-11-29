import { bayOrder, bayRects, wholeRects, type BayId } from "@/lib/bays";

export type BayState = "off" | "on" | "lit" | "solid";

export type BayView = { id: BayId; label?: string; state: BayState; flicker?: boolean };

// The lit grid as a diagram. Boxes rather than SVG, so position and size can
// transition between the whole block and the separated bays.
export function Bays({
  bays,
  whole = false,
  wholeLabel,
  className = "",
}: {
  bays: BayView[];
  whole?: boolean;
  wholeLabel?: string;
  className?: string;
}) {
  const byId = new Map(bays.map((bay) => [bay.id, bay]));

  return (
    <div className={`bays ${className}`} data-whole={whole} aria-hidden="true">
      {bayOrder.map((id) => {
        const bay = byId.get(id);
        const [x, y, width, height] = (whole ? wholeRects : bayRects)[id];
        return (
          <div
            key={id}
            className="bay"
            data-state={bay?.state ?? "off"}
            data-flicker={bay?.flicker ?? false}
            style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
          >
            {bay?.label && <span className="bay-label">{bay.label}</span>}
          </div>
        );
      })}
      {wholeLabel && (
        <span className="bays-whole-label bay-label" style={{ opacity: whole ? 1 : 0, color: "var(--fg)" }}>
          {wholeLabel}
        </span>
      )}
    </div>
  );
}
