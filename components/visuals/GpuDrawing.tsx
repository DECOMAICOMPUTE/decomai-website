// A generic graphics card, front-on, as a hairline drawing (DEC-038). It is the
// poster and fallback for the 3D card: tablets, no WebGL, reduced motion.

const FANS = [150, 290, 430];

function Fan({ cx }: { cx: number }) {
  return (
    <g>
      <circle cx={cx} cy="190" r="62" className="gpu2-ring" />
      <circle cx={cx} cy="190" r="56" className="gpu2-well" />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={`M${cx} 190m0 -16q22 -18 10 -38`}
          transform={`rotate(${i * 40} ${cx} 190)`}
          className="gpu2-blade"
        />
      ))}
      <circle cx={cx} cy="190" r="16" className="gpu2-hub" />
      <circle cx={cx} cy="190" r="7" className="gpu2-cap" />
    </g>
  );
}

export function GpuDrawing() {
  return (
    <svg viewBox="0 0 560 330" aria-hidden="true" className="h-auto w-full">
      <rect x="40" y="96" width="14" height="200" rx="2" className="gpu2-bracket" />
      {[118, 148, 178, 214].map((y) => (
        <rect key={y} x="43" y={y} width="8" height="22" rx="1" className="gpu2-port" />
      ))}
      <rect x="58" y="96" width="470" height="188" rx="16" className="gpu2-shroud" />
      {Array.from({ length: 52 }, (_, i) => (
        <line key={i} x1={74 + i * 8.6} y1="88" x2={74 + i * 8.6} y2="96" className="gpu2-fin" />
      ))}
      {FANS.map((cx) => (
        <Fan key={cx} cx={cx} />
      ))}
      <line x1="76" y1="272" x2="510" y2="272" className="gpu2-trim" />
      <rect x="150" y="284" width="140" height="12" className="gpu2-pins" />
      <g transform="translate(470 66) scale(0.18)">
        {[
          [8, 8, 30, 48],
          [8, 66, 30, 26],
          [48, 8, 44, 20],
          [48, 72, 44, 20],
        ].map(([x, y, w, h]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="2" className="gpu2-logo" />
        ))}
        <rect x="46" y="36" width="48" height="28" rx="2" className="gpu2-lit" />
      </g>
    </svg>
  );
}
