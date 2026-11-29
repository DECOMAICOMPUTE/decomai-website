// A generic graphics card for the pricing hero (DEC-038). Not any vendor's product.
// Built from boxes and cylinders, lit by a soft environment; the brand's lit grid
// sits on the top edge. Nothing renders unless something is moving.
import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  TorusGeometry,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { lightsOn } from "@/lib/lit-pose";

export type GpuScene = {
  setPointer(x: number, y: number): void;
  clearPointer(): void;
  setDrift(amount: number): void;
  setVisible(visible: boolean): void;
  resize(width: number, height: number): void;
  dispose(): void;
};

const LENGTH = 30;
const HEIGHT = 11.6;
const DEPTH = 2.6;
const FANS = [-9.6, 0, 9.6];
const FAN_RADIUS = 4.3;
const INTRO = 3.2;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export async function createGpuScene(canvas: HTMLCanvasElement, onContextLost: () => void): Promise<GpuScene> {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = NeutralToneMapping;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.75;
  scene.add(new HemisphereLight("#fff6ec", "#2a241e", 0.9));
  const key = new DirectionalLight("#fffaf2", 1.8);
  key.position.set(-20, 30, 40);
  scene.add(key);

  const camera = new PerspectiveCamera(22, 1, 1, 500);
  camera.position.set(0, 0, 96);

  const materials: Material[] = [];
  const geometries: BufferGeometry[] = [];
  const keep = <T extends Material>(material: T) => (materials.push(material), material);
  const geo = <T extends BufferGeometry>(geometry: T) => (geometries.push(geometry), geometry);

  const shroudMat = keep(new MeshStandardMaterial({ color: "#1d1a17", roughness: 0.42, metalness: 0.55 }));
  const trimMat = keep(new MeshStandardMaterial({ color: "#e9e4da", roughness: 0.5, metalness: 0.1 }));
  const metalMat = keep(new MeshStandardMaterial({ color: "#b9b2a8", roughness: 0.28, metalness: 0.95 }));
  const darkMat = keep(new MeshStandardMaterial({ color: "#0e0c0a", roughness: 0.8, metalness: 0.2 }));
  const pcbMat = keep(new MeshStandardMaterial({ color: "#2b2620", roughness: 0.7, metalness: 0.2 }));
  const bladeMat = keep(new MeshStandardMaterial({ color: "#3a342e", roughness: 0.5, metalness: 0.3 }));
  const litMat = keep(
    new MeshStandardMaterial({ color: "#4a1a08", emissive: "#ff5a1f", emissiveIntensity: 0.9, roughness: 0.6, toneMapped: false, transparent: true }),
  );

  const card = new Group();
  scene.add(card);

  const box = (w: number, h: number, d: number, material: Material, x = 0, y = 0, z = 0, parent: Group = card) => {
    const mesh = new Mesh(geo(new BoxGeometry(w, h, d)), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // Shroud, backplate, board and connector.
  const shroud = new Mesh(geo(new RoundedBoxGeometry(LENGTH, HEIGHT, DEPTH, 4, 0.7)), shroudMat);
  card.add(shroud);
  box(LENGTH - 0.6, HEIGHT - 0.4, 0.25, metalMat, 0, 0, -DEPTH / 2 - 0.55);
  box(LENGTH - 1, HEIGHT - 0.2, 0.18, pcbMat, 0.2, -0.2, -DEPTH / 2 - 0.25);
  box(8.5, 1, 0.2, metalMat, -3.2, -HEIGHT / 2 - 0.55, -DEPTH / 2 - 0.25);
  box(LENGTH - 2, 0.18, 0.08, trimMat, 0, -HEIGHT / 2 + 0.45, DEPTH / 2 + 0.02);

  // Heatsink fins visible along the top edge.
  const fins = new InstancedMesh(geo(new BoxGeometry(0.09, 0.7, DEPTH - 0.4)), metalMat, 42);
  const matrix = new Matrix4();
  for (let i = 0; i < 42; i++) {
    matrix.makeTranslation(-LENGTH / 2 + 1.4 + i * 0.5, HEIGHT / 2 + 0.2, 0);
    fins.setMatrixAt(i, matrix);
  }
  card.add(fins);

  // Bracket with ports, at the left end.
  const bracket = new Group();
  bracket.position.set(-LENGTH / 2 - 0.25, 0, -0.6);
  card.add(bracket);
  box(0.18, HEIGHT + 1.6, DEPTH + 1.6, metalMat, 0, 0.4, 0, bracket);
  for (const [y, h] of [
    [3.2, 1.2],
    [1, 1.2],
    [-1.2, 1.2],
    [-3.6, 1.6],
  ]) {
    box(0.22, h, 1.3, darkMat, -0.12, y, 0.2, bracket);
  }

  // Power connector on the top edge, and the lit grid beside it.
  box(2.4, 0.7, 1.2, darkMat, 6.4, HEIGHT / 2 + 0.25, -0.4);
  // A raised plate on the top edge carries the lit grid.
  box(6.6, 0.3, DEPTH - 0.2, shroudMat, 11.4, HEIGHT / 2 + 0.12, 0);
  const logo = new Group();
  logo.position.set(11.4, HEIGHT / 2 + 0.3, 0);
  logo.rotation.x = -Math.PI / 2;
  card.add(logo);
  const bay = (x: number, y: number, w: number, h: number, material: Material) => {
    const s = 0.05;
    const mesh = new Mesh(geo(new BoxGeometry(w * s, h * s, 0.12)), material);
    mesh.position.set((x + w / 2 - 50) * s, -(y + h / 2 - 50) * s, 0);
    logo.add(mesh);
  };
  bay(6, 6, 34, 52, trimMat);
  bay(6, 64, 34, 30, trimMat);
  bay(46, 6, 48, 24, trimMat);
  bay(46, 70, 48, 24, trimMat);
  bay(46, 36, 48, 28, litMat);

  // Fans: a dark well, a trim ring, nine pitched blades and a hub.
  const fans = FANS.map((x) => {
    const holder = new Group();
    holder.position.set(x, 0, DEPTH / 2 + 0.01);
    card.add(holder);
    const well = new Mesh(geo(new CylinderGeometry(FAN_RADIUS, FAN_RADIUS, 0.05, 48)), darkMat);
    well.rotation.x = Math.PI / 2;
    holder.add(well);
    const ring = new Mesh(geo(new TorusGeometry(FAN_RADIUS, 0.12, 8, 64)), trimMat);
    ring.position.z = 0.06;
    holder.add(ring);
    const rotor = new Group();
    rotor.position.z = 0.12;
    holder.add(rotor);
    const blade = geo(new BoxGeometry(0.62, FAN_RADIUS - 1.35, 0.05));
    for (let i = 0; i < 11; i++) {
      const pivot = new Group();
      pivot.rotation.z = (i / 11) * Math.PI * 2;
      const mesh = new Mesh(blade, bladeMat);
      mesh.position.y = (FAN_RADIUS - 1.35) / 2 + 1.1;
      // Swept and pitched, so blades overlap like a real fan.
      mesh.rotation.set(0, 0.55, 0.32);
      pivot.add(mesh);
      rotor.add(pivot);
    }
    const hub = new Mesh(geo(new CylinderGeometry(1.15, 1.15, 0.3, 32)), shroudMat);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    const cap = new Mesh(geo(new CylinderGeometry(0.5, 0.5, 0.32, 24)), trimMat);
    cap.rotation.x = Math.PI / 2;
    rotor.add(cap);
    return rotor;
  });

  // State
  let time = 0;
  let spin = 0;
  let drift = 0;
  let targetDrift = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };
  let lastPointer = { x: 0, y: 0 };
  let visible = true;
  let frame = 0;
  let last = 0;

  function apply() {
    const intro = smooth(0, 1.7, time);
    card.rotation.set(
      0.32 * intro + pointer.y * 0.18,
      -Math.PI / 2 + (Math.PI / 2 - 0.5) * intro + pointer.x * 0.35 + drift * 0.4,
      -0.04 * intro,
    );
    card.position.y = -0.6 + (1 - intro) * -2;
    litMat.opacity = time < 1.3 ? 0 : lightsOn(clamp((time - 1.3) / 1.2));
  }

  function tick(now: number) {
    frame = 0;
    const delta = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
    last = now;
    let moving = false;
    if (time < INTRO) {
      time = Math.min(INTRO, time + delta);
      moving = true;
    }
    // Fans spin up during the intro, then whenever the pointer moves fast.
    const introSpin = time < INTRO ? 14 * (1 - smooth(1.4, INTRO, time)) : 0;
    spin = Math.max(introSpin, spin * Math.exp(-delta * 1.6));
    if (spin > 0.05) {
      fans.forEach((rotor, i) => (rotor.rotation.z -= spin * delta * (1 + i * 0.04)));
      moving = true;
    }
    const ease = (current: number, target: number, rate: number) => {
      const next = current + (target - current) * (1 - Math.exp(-delta * rate));
      if (Math.abs(target - next) < 0.0005) return target;
      moving = true;
      return next;
    };
    pointer.x = ease(pointer.x, pointer.active ? pointer.tx : 0, 5);
    pointer.y = ease(pointer.y, pointer.active ? pointer.ty : 0, 5);
    drift = ease(drift, targetDrift, 6);
    apply();
    renderer.render(scene, camera);
    if (moving && visible) schedule();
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

  apply();
  await renderer.compileAsync(scene, camera);

  return {
    setPointer(x, y) {
      const speed = Math.hypot(x - lastPointer.x, y - lastPointer.y);
      lastPointer = { x, y };
      spin = Math.min(18, spin + speed * 40);
      pointer.tx = clamp(x, -1, 1);
      pointer.ty = clamp(y, -1, 1);
      pointer.active = true;
      schedule();
    },
    clearPointer() {
      pointer.active = false;
      schedule();
    },
    setDrift(amount) {
      targetDrift = amount;
      schedule();
    },
    setVisible(next) {
      visible = next;
      if (next) schedule();
    },
    resize(width, height) {
      if (!width || !height) return;
      camera.aspect = width / height;
      const span = Math.max(29, 44 / camera.aspect);
      camera.position.z = span / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      apply();
      renderer.render(scene, camera);
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", contextLost);
      fins.dispose();
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      environment.dispose();
      renderer.dispose();
    },
  };
}
