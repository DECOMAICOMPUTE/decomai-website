// An exploded technical drawing of a DECOM machine (DEC-033). Parts are Carbon fills
// with hairline edges, so hidden lines drop out the way they do in an engineering
// drawing; only the lit bay is solid Signal. Scroll position drives everything, and
// nothing renders unless something is moving.
import {
  BoxGeometry,
  CylinderGeometry,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Material,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bayRects } from "@/lib/bays";
import { lightsOn } from "@/lib/lit-pose";

export type PartId = "gpu" | "memory" | "storage" | "network" | "software";
export const CALLOUT_PARTS: PartId[] = ["gpu", "memory", "storage", "network", "software"];

export type Callout = { x: number; y: number; visible: number; active: boolean };

export type ExplodedScene = {
  setProgress(progress: number): void;
  setVisible(visible: boolean): void;
  resize(width: number, height: number): void;
  dispose(): void;
};

const CARBON = "#15120f";
const PAPER = "#f3f0ea";
const DUST = "#a39a90";
const CONCRETE = "#6b6359";
const SIGNAL = "#ff5a1f";
const WALL = 2.2;
const HEIGHT = 12;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Logo coordinates to the plan: x right, logo y runs toward the viewer as +Z. */
const px = (x: number) => x - 50;
const pz = (y: number) => y - 50;

type Box = [cx: number, cy: number, cz: number, sx: number, sy: number, sz: number];

function boxes(items: Box[]) {
  return items.map(([cx, cy, cz, sx, sy, sz]) => {
    const geometry = new BoxGeometry(sx, sy, sz);
    geometry.translate(cx, cy, cz);
    return geometry;
  });
}

function frameFor([x, y, w, h]: [number, number, number, number]): Box[] {
  const cx = px(x + w / 2);
  const cz = pz(y + h / 2);
  return [
    [px(x) + WALL / 2, HEIGHT / 2, cz, WALL, HEIGHT, h],
    [px(x + w) - WALL / 2, HEIGHT / 2, cz, WALL, HEIGHT, h],
    [cx, HEIGHT / 2, pz(y) + WALL / 2, w - WALL * 2, HEIGHT, WALL],
    [cx, HEIGHT / 2, pz(y + h) - WALL / 2, w - WALL * 2, HEIGHT, WALL],
  ];
}

/** Abstract hardware. No model, count or capacity is implied. */
function hardware(id: Exclude<PartId, "software">): BufferGeometry[] {
  const [x, y, w, h] = bayRects[id];
  const x0 = px(x) + WALL + 1.2;
  const x1 = px(x + w) - WALL - 1.2;
  const z0 = pz(y) + WALL + 1.2;
  const z1 = pz(y + h) - WALL - 1.2;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const width = x1 - x0;
  const depth = z1 - z0;

  if (id === "gpu") {
    const fins: Box[] = Array.from({ length: 9 }, (_, i) => [x0 + 1 + (i * (width - 2)) / 8, 5.4, cz, 0.7, 8.6, depth - 2]);
    return boxes([[cx, 0.6, cz, width, 1.2, depth], ...fins, [cx, 10.2, cz, width, 0.8, 3]]);
  }
  if (id === "memory") {
    const items: Box[] = [];
    for (let i = 0; i < 5; i++) {
      const z = z0 + 1.6 + (i * (depth - 3.2)) / 4;
      items.push([cx, 4.6, z, width - 2, 8, 0.6]);
      for (let k = 0; k < 4; k++) items.push([x0 + 4 + k * ((width - 8) / 3), 4.2, z + 0.6, 4.2, 3, 0.6]);
    }
    return boxes([[cx, 0.4, cz, width, 0.8, depth], ...items]);
  }
  if (id === "storage") {
    const parts: BufferGeometry[] = [];
    for (const i of [0, 1]) {
      for (const j of [0, 1]) {
        const sx = x0 + width * (0.25 + 0.5 * i);
        const sz = z0 + depth * (0.25 + 0.5 * j);
        parts.push(...boxes([[sx, 2.2, sz, width / 2 - 1.6, 4.4, depth / 2 - 1.6]]));
        const platter = new CylinderGeometry(Math.min(width, depth) / 4 - 1.6, Math.min(width, depth) / 4 - 1.6, 0.6, 28);
        platter.translate(sx, 4.8, sz);
        parts.push(platter);
      }
    }
    return parts;
  }
  const ports: Box[] = Array.from({ length: 6 }, (_, i) => [x0 + 2.6 + (i * (width - 5.2)) / 5, 2.4, z1 - 2.4, 3.8, 3.2, 3.8]);
  return boxes([[cx, 0.4, cz, width, 0.8, depth], [cx, 1.6, cz - depth / 4, width - 2, 1.6, 1.2], ...ports]);
}

type Part = {
  id: string;
  group: Group;
  line: LineBasicMaterial;
  anchor: Vector3;
  lift: number;
};

export async function createExplodedScene(
  canvas: HTMLCanvasElement,
  onFrame: (callouts: Callout[]) => void,
  onContextLost: () => void,
): Promise<ExplodedScene> {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 10, 3000);
  const target = new Vector3(0, 14, 0);

  const materials: Material[] = [];
  const geometries: BufferGeometry[] = [];
  const keep = <T extends Material>(material: T) => (materials.push(material), material);
  const fill = keep(new MeshBasicMaterial({ color: CARBON, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const signalFill = keep(
    new MeshBasicMaterial({ color: SIGNAL, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true }),
  );

  const root = new Group();
  scene.add(root);

  // A part: merged Carbon fill for hidden-line removal, plus its hairline edges.
  function part(id: string, pieces: BufferGeometry[], lift: number, color: string, solid = false): Part {
    const merged = mergeGeometries(pieces.map((piece) => piece.toNonIndexed()), false)!;
    pieces.forEach((piece) => piece.dispose());
    const edges = new EdgesGeometry(merged, 24);
    geometries.push(merged, edges);
    const line = keep(new LineBasicMaterial({ color, transparent: true }));
    const group = new Group();
    group.add(new Mesh(merged, solid ? signalFill : fill));
    group.add(new LineSegments(edges, line));
    root.add(group);
    merged.computeBoundingBox();
    const box = merged.boundingBox!;
    return { id, group, line, lift, anchor: new Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2) };
  }

  const base = part("base", boxes([[0, -1.6, 0, 108, 3.2, 108], ...[-48, 48].flatMap((a) => [-48, 48].map((b): Box => [a, -4.2, b, 6, 2, 6]))]), -22, CONCRETE);
  const frames = part(
    "frames",
    boxes((["gpu", "memory", "storage", "network"] as const).flatMap((id) => frameFor(bayRects[id]))),
    0,
    CONCRETE,
  );
  const gpu = part("gpu", hardware("gpu"), 40, DUST);
  const memory = part("memory", hardware("memory"), 48, DUST);
  const storage = part("storage", hardware("storage"), 30, DUST);
  const network = part("network", hardware("network"), 34, DUST);
  const [sx, sy, sw, sh] = bayRects.software;
  const software = part("software", boxes([[px(sx + sw / 2), 5, pz(sy + sh / 2), sw, 10, sh]]), 20, CARBON, true);

  // The lid carries the logo: four engraved bays and the lit bay, so the closed
  // machine seen from above is the symbol.
  const lidPieces = boxes([[0, 13.6, 0, 100, 1.6, 100]]);
  const lid = part("lid", lidPieces, 104, DUST);
  const engraving = keep(new LineBasicMaterial({ color: PAPER, transparent: true }));
  (["gpu", "memory", "storage", "network"] as const).forEach((id) => {
    const [x, y, w, h] = bayRects[id];
    const outline = new EdgesGeometry(new PlaneGeometry(w - 2, h - 2));
    outline.rotateX(-Math.PI / 2);
    outline.translate(px(x + w / 2), 14.45, pz(y + h / 2));
    geometries.push(outline);
    lid.group.add(new LineSegments(outline, engraving));
  });
  const litPlane = new PlaneGeometry(sw, sh);
  litPlane.rotateX(-Math.PI / 2);
  litPlane.translate(px(sx + sw / 2), 14.5, pz(sy + sh / 2));
  geometries.push(litPlane);
  const litMaterial = keep(new MeshBasicMaterial({ color: SIGNAL, transparent: true }));
  lid.group.add(new Mesh(litPlane, litMaterial));

  const blocks = [gpu, memory, storage, network];
  const parts = [base, frames, ...blocks, software, lid];
  const calloutParts = [...blocks, software];

  // State
  let progress = 0;
  let target_ = 0;
  let visible = true;
  let frame = 0;
  let last = 0;
  let flickerStart = -1;
  const projected = new Vector3();

  function apply(now: number) {
    const s = progress;
    const open = smooth(0.08, 0.34, s) * (1 - smooth(0.84, 0.95, s));
    const focus = s >= 0.38 && s < 0.84 ? Math.min(3, Math.floor((s - 0.38) / 0.115)) : -1;

    parts.forEach((p, i) => {
      const stagger = clamp(open * 1.25 - i * 0.04);
      const focused = blocks.indexOf(p) === focus && focus >= 0;
      const extra = focused ? 7 * smooth(0, 1, Math.min(1, (s - 0.38 - focus * 0.115) / 0.03)) : 0;
      p.group.position.y = p.lift * smooth(0, 1, stagger) + extra;
      if (blocks.includes(p)) {
        p.line.color.set(focused ? PAPER : DUST);
        p.line.opacity = focus < 0 || focused ? 1 : 0.45;
      }
    });
    frames.line.opacity = focus < 0 ? 1 : 0.6;

    // Camera: three-quarter view, a slow orbit while apart, then straight down.
    const top = smooth(0.86, 1, s);
    const yaw = mix(0.62 + 0.42 * smooth(0.08, 0.84, s), 0, top);
    const pitch = mix(0.5 + 0.04 * open, 1.535, top);
    const span = mix(150 + 92 * open, 128, top);
    const distance = span / 2 / Math.tan((camera.fov * Math.PI) / 360) / Math.min(1, camera.aspect * 0.95);
    target.y = mix(14 + 34 * open, 14, top);
    camera.position.set(
      target.x + distance * Math.cos(pitch) * Math.sin(yaw),
      target.y + distance * Math.sin(pitch),
      target.z + distance * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(target);

    // The lit bay switches on with the brand flicker once the lid lands.
    if (s > 0.95 && flickerStart < 0) flickerStart = now;
    if (s < 0.9) flickerStart = -1;
    const flicker = flickerStart < 0 ? 0 : lightsOn(Math.min(1, (now - flickerStart) / 1200));
    litMaterial.opacity = flicker;
    signalFill.opacity = 1;

    // Callouts follow their parts, in canvas pixels.
    root.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const box = canvas.getBoundingClientRect();
    onFrame(
      calloutParts.map((p, i) => {
        projected.copy(p.anchor).applyMatrix4(p.group.matrixWorld).project(camera);
        return {
          x: (projected.x * 0.5 + 0.5) * box.width,
          y: (-projected.y * 0.5 + 0.5) * box.height,
          visible: open,
          active: i === focus,
        };
      }),
    );
    return flickerStart >= 0 && now - flickerStart < 1250;
  }

  function tick(now: number) {
    frame = 0;
    const delta = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
    last = now;
    const next = progress + (target_ - progress) * (1 - Math.exp(-delta * 8));
    progress = Math.abs(target_ - next) < 0.0004 ? target_ : next;
    const flickering = apply(now);
    renderer.render(scene, camera);
    if ((progress !== target_ || flickering) && visible) schedule();
    else last = 0;
  }

  function schedule() {
    if (!frame && visible) frame = requestAnimationFrame(tick);
  }

  const contextLost = (event: Event) => {
    event.preventDefault();
    onContextLost();
  };
  canvas.addEventListener("webglcontextlost", contextLost);

  apply(performance.now());
  await renderer.compileAsync(scene, camera);

  return {
    setProgress(value) {
      target_ = clamp(value);
      schedule();
    },
    setVisible(next) {
      visible = next;
      if (next) schedule();
    },
    resize(width, height) {
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      apply(performance.now());
      renderer.render(scene, camera);
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", contextLost);
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
    },
  };
}
