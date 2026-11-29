// One drawing per workload, each showing how that work behaves (DEC-034). Every
// element sits at its finished position; CSS in globals.css plays it in, using the
// per-element delay in --t. Nothing here is a measurement or a product claim.

const t = (ms: number) => ({ "--t": `${Math.round(ms)}ms` }) as React.CSSProperties;
const vars = (values: Record<string, string>) => values as React.CSSProperties;

function Label({ x, y, children, anchor = "start" }: { x: number; y: number; children: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className="wl-label">
      {children}
    </text>
  );
}

/* LLM inference: the prompt loads into memory, then each token is one pass of the
   GPU over the weights, one more cell of context, one more word out. */
export function LlmScene() {
  const columns = 9;
  const cell = 16;
  const gap = 2;
  const x0 = 34;
  const y0 = 66;
  const prompt = 8;
  const tokens = 12;
  const words = [26, 14, 34, 20, 12, 30, 22, 16, 28, 18, 24, 14];
  let wx = 356;
  let wy = 78;
  const placed = words.map((width) => {
    if (wx + width > 462) {
      wx = 356;
      wy += 20;
    }
    const spot = { x: wx, y: wy, width };
    wx += width + 6;
    return spot;
  });
  const cursor = { x: wx, y: wy };

  return (
    <svg viewBox="0 0 480 330" className="h-auto w-full" aria-hidden="true">
      <rect x="20" y="36" width="190" height="252" rx="2" className="wl-frame" />
      <Label x={30} y={278}>Memory</Label>
      <Label x={34} y={58}>Weights</Label>
      {Array.from({ length: 10 }, (_, row) =>
        Array.from({ length: columns }, (_, column) => {
          const index = row * columns + column;
          const x = x0 + column * (cell + gap);
          const y = y0 + row * (cell + gap) + (row >= 6 ? 14 : 0);
          if (row < 6) return <rect key={index} x={x} y={y} width={cell} height={cell} className="wl-weight" />;
          const slot = index - 6 * columns;
          const filled = slot < prompt + tokens;
          const delay = slot < prompt ? 120 + slot * 90 : 1100 + (slot - prompt) * 300 + 150;
          return (
            <rect
              key={index}
              x={x}
              y={y}
              width={cell}
              height={cell}
              className={filled ? "wl-context" : "wl-empty"}
              data-in={filled ? "" : undefined}
              style={filled ? t(delay) : undefined}
            />
          );
        }),
      )}
      <Label x={34} y={y0 + 6 * (cell + gap) + 9}>Context</Label>

      <path d="M210 120H232M210 162H232M210 204H232" className="wl-bus" />
      <rect x="232" y="36" width="100" height="252" rx="2" className="wl-frame" />
      <Label x={242} y={278}>GPU</Label>
      <line x1="242" y1="66" x2="322" y2="66" className="wl-head" style={t(1100)} />
      {Array.from({ length: 7 }, (_, i) => (
        <line key={i} x1={248 + i * 11} y1="80" x2={248 + i * 11} y2="250" className="wl-fin" />
      ))}

      <path d="M332 162H346" className="wl-bus" />
      <Label x={356} y={58}>Tokens out</Label>
      {placed.map((spot, i) => (
        <rect key={i} x={spot.x} y={spot.y} width={spot.width} height="10" rx="1" className="wl-token" data-in="" style={t(1100 + i * 300 + 240)} />
      ))}
      <rect x={cursor.x} y={cursor.y} width="6" height="10" className="wl-cursor" data-in="" style={t(1100 + tokens * 300 + 200)} />
    </svg>
  );
}

const level = (i: number, n: number, seed: number) => {
  const envelope = Math.sin((Math.PI * (i + 0.5)) / n);
  const texture = Math.abs(Math.sin(i * 1.31 + seed) * Math.cos(i * 0.47 + seed * 2));
  return 4 + 30 * envelope * (0.35 + 0.65 * texture);
};

/* Voice AI: the caller stops speaking, the pipeline runs through the gap, then your
   software answers. The gap is what the caller hears as a pause. */
export function VoiceScene() {
  const start = 40;
  const end = 450;
  const duration = 4600;
  const at = (x: number) => ((x - start) / (end - start)) * duration;
  const caller = Array.from({ length: 34 }, (_, i) => 44 + i * 5);
  const reply = Array.from({ length: 24 }, (_, i) => 332 + i * 5);
  const stages = [
    { x: 228, y: 150, name: "Transcribe" },
    { x: 262, y: 186, name: "Respond" },
    { x: 296, y: 222, name: "Speak" },
  ];

  return (
    <svg viewBox="0 0 480 330" className="h-auto w-full" aria-hidden="true">
      <defs>
        <pattern id="wl-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" className="wl-hatch-line" />
        </pattern>
      </defs>
      <Label x={40} y={60}>Caller</Label>
      <Label x={40} y={200}>Your software</Label>
      <line x1="40" y1="108" x2="450" y2="108" className="wl-lane" />
      <line x1="40" y1="248" x2="450" y2="248" className="wl-lane" />

      <rect x="216" y="76" width="108" height="200" className="wl-gap" data-in="" style={t(at(216))} />
      <Label x={270} y={298} anchor="middle">The pause they hear</Label>

      {caller.map((x, i) => {
        const h = level(i, caller.length, 1);
        return <rect key={x} x={x} y={108 - h / 2} width="2.4" height={h} rx="1" className="wl-wave" data-in="" style={t(at(x))} />;
      })}

      <path
        d={`M214 108V128H${stages[0].x}V${stages[1].y}H${stages[1].x}V${stages[2].y}H${stages[2].x}V248H330`}
        pathLength={1}
        className="wl-route"
        style={t(at(216))}
      />
      {stages.map((stage) => (
        <g key={stage.name} data-in="" style={t(at(stage.x))}>
          <rect x={stage.x - 3.5} y={stage.y - 3.5} width="7" height="7" className="wl-stage" />
          <Label x={stage.x + 9} y={stage.y + 3}>{stage.name}</Label>
        </g>
      ))}

      {reply.map((x, i) => {
        const h = level(i, reply.length, 4);
        return <rect key={x} x={x} y={248 - h / 2} width="2.4" height={h} rx="1" className="wl-reply" data-in="" style={t(at(x))} />;
      })}

      <line x1="40" y1="312" x2="450" y2="312" className="wl-lane" />
      {Array.from({ length: 21 }, (_, i) => (
        <line key={i} x1={40 + i * 20.5} y1="309" x2={40 + i * 20.5} y2="315" className="wl-lane" />
      ))}
      <line x1={end} y1="66" x2={end} y2="316" className="wl-playhead" style={vars({ "--t": "0ms", "--travel": `${start - end}px`, "--d": `${duration}ms` })} />
    </svg>
  );
}

/* Computer vision: frames queue in storage, move into the GPU as a batch, get
   scanned, and leave with what was found marked. Storage keeps the line moving. */
export function VisionScene() {
  const batch = [0, 1, 2, 3];
  const storage = (k: number) => ({ x: 35, y: 68 + k * 46 });
  const inGpu = (k: number) => ({ x: 194 + k * 8, y: 98 + k * 18 });
  const output = (k: number) => ({ x: 360, y: 64 + k * 54 });
  const shapes = [
    { c: [30, 22], r: 9, box: [62, 14, 22, 20] },
    { c: [70, 24], r: 7, box: [14, 12, 26, 22] },
    { c: [48, 20], r: 10, box: [10, 22, 18, 14] },
    { c: [22, 26], r: 6, box: [50, 10, 30, 24] },
  ];

  return (
    <svg viewBox="0 0 480 330" className="h-auto w-full" aria-hidden="true">
      <rect x="20" y="36" width="130" height="252" rx="2" className="wl-frame" />
      <Label x={30} y={278}>Storage</Label>
      {[0, 1, 2, 3].map((k) => {
        const p = storage(k);
        return <rect key={k} x={p.x} y={p.y} width="100" height="44" className="wl-queued" />;
      })}

      <path d="M150 162H180M330 162H350" className="wl-bus" />
      <rect x="180" y="36" width="150" height="252" rx="2" className="wl-frame" />
      <Label x={190} y={278}>GPU</Label>
      <line x1="186" y1="90" x2="324" y2="90" className="wl-scan" style={t(1900)} />

      <Label x={360} y={52}>Results</Label>
      {batch.map((k) => {
        const home = output(k);
        const from = storage(k);
        const mid = inGpu(k);
        const shape = shapes[k];
        const [bx, by, bw, bh] = shape.box;
        const brackets = [
          `M${bx} ${by + 5}V${by}H${bx + 5}`,
          `M${bx + bw - 5} ${by}H${bx + bw}V${by + 5}`,
          `M${bx + bw} ${by + bh - 5}V${by + bh}H${bx + bw - 5}`,
          `M${bx + 5} ${by + bh}H${bx}V${by + bh - 5}`,
        ].join("");
        return (
          <g
            key={k}
            transform={`translate(${home.x} ${home.y})`}
            style={vars({
              "--sx": `${from.x - home.x}px`,
              "--sy": `${from.y - home.y}px`,
              "--bx": `${mid.x - home.x}px`,
              "--by": `${mid.y - home.y}px`,
              "--t1": `${k * 380}ms`,
              "--t2": `${2900 + k * 200}ms`,
            })}
          >
            <g className="wl-card">
              <rect width="100" height="44" className="wl-photo" />
              <path d="M0 34H100" className="wl-scene" />
              <circle cx={shape.c[0]} cy={shape.c[1]} r={shape.r} className="wl-scene" />
              <rect x={bx + 3} y={by + 3} width={bw - 6} height={bh - 6} className="wl-scene" />
              <path d={brackets} pathLength={1} className="wl-bracket" style={t(3300 + k * 200)} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
