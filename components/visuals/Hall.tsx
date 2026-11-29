// A strip of the floor plan for the footer. When it comes into view a wave of light
// runs across every bay, then one stays switched on: many dark spaces, one switched on.
const MODULE: [number, number, number, number][] = [
  [6, 6, 34, 52],
  [6, 64, 34, 30],
  [46, 6, 48, 24],
  [46, 36, 48, 28],
  [46, 70, 48, 24],
];
const STEP = 108;

export function Hall({ modules = 12, lit = 8 }: { modules?: number; lit?: number }) {
  return (
    <svg viewBox={`0 0 ${modules * STEP - 8} 100`} aria-hidden="true" className="h-auto w-full">
      {Array.from({ length: modules }, (_, column) =>
        MODULE.map(([x, y, w, h], bay) => {
          const isLit = column === lit && bay === 3;
          return (
            <rect
              key={`${column}-${bay}`}
              x={column * STEP + x}
              y={y}
              width={w}
              height={h}
              rx="2"
              className={isLit ? "hall-lit" : "hall-bay"}
              style={{ "--d": `${column * 70 + bay * 22}ms` } as React.CSSProperties}
            />
          );
        }),
      )}
    </svg>
  );
}
