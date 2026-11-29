// The lit grid as a physical object, for capable desktops only. Loaded with a dynamic
// import after first paint (DEC-030). Each bay is a room whose walls are the logo's
// 4-unit stroke, so seen from above it is exactly the symbol. Nothing renders unless
// something is moving: the loop stops at rest and wakes on scroll or pointer input.
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { bayOrder, bayRects, type BayId, type Rect } from "@/lib/bays";
import { enginePose, HERO_SECONDS, heroPose, ROOM_HEIGHT, WALL, type LitPose } from "@/lib/lit-pose";

export type LitVariant = "hero" | "engine";

export type LitScene = {
  setProgress(step: number): void;
  setDrift(amount: number): void;
  setPointer(x: number, y: number): void;
  clearPointer(): void;
  setVisible(visible: boolean): void;
  resize(width: number, height: number): void;
  dispose(): void;
};

const FOV = 20;
const VIEW = { hero: 128, engine: 150 };
const LABELS: Record<BayId, string> = {
  gpu: "GPU",
  memory: "Memory",
  storage: "Storage",
  network: "Network",
  software: "Your software",
};
const SIGNAL = new Color("#ff5a1f");
const DORMANT = new Color("#4f4840");
const CONTENT_RISE = 10;

type Box = [x: number, y: number, z: number, sx: number, sy: number, sz: number];

const spread = (count: number, span: number) =>
  Array.from({ length: count }, (_, i) => (count === 1 ? 0 : -span / 2 + (span * i) / (count - 1)));

/** Abstract hardware for each room. No model, count or capacity is implied. */
function hardware(id: BayId, [, , width, depth]: Rect): Box[] {
  const w = width - WALL * 2 - 3;
  const d = depth - WALL * 2 - 3;
  if (id === "gpu") return spread(7, w - 1).map((x) => [x, 0, 4.5, 1, d, 9]);
  if (id === "memory") return spread(10, w - 1.5).map((x) => [x, 0, 4, 1.5, d, 8]);
  if (id === "storage") {
    const items: Box[] = [];
    for (const x of spread(3, w - w / 3)) for (const y of spread(3, d - d / 3)) items.push([x, y, 3, w / 3 - 1.6, d / 3 - 1.6, 6]);
    return items;
  }
  if (id === "network") {
    return [
      ...spread(7, w - w / 7).map((x): Box => [x, -d / 2 + 2.2, 2.5, w / 7 - 1.6, 4, 5]),
      [0, d / 6, 0.8, w, d * 0.55, 1.6],
    ];
  }
  return [];
}

function labelTexture(text: string, family: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 112;
  const context = canvas.getContext("2d")!;
  context.font = `500 50px ${family}`;
  (context as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "6px";
  context.textAlign = "center";
  context.textBaseline = "middle";
  // A Carbon plate keeps the label readable over pale walls.
  const plate = context.measureText(text.toUpperCase()).width + 64;
  context.fillStyle = "#15120f";
  context.beginPath();
  context.roundRect((canvas.width - plate) / 2, 14, plate, canvas.height - 28, 8);
  context.fill();
  context.fillStyle = "#f3f0ea";
  context.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2 + 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export async function createLitScene(
  canvas: HTMLCanvasElement,
  variant: LitVariant,
  onContextLost: () => void,
): Promise<LitScene> {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-plex-mono").trim() || "monospace";
  await document.fonts.load(`500 52px ${family}`).catch(() => undefined);
  const yieldToMain = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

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
  scene.environmentIntensity = 0.4;
  await yieldToMain();

  const camera = new PerspectiveCamera(FOV, 1, 10, 2000);
  camera.position.z = VIEW[variant] / 2 / Math.tan((FOV * Math.PI) / 360);

  scene.add(new HemisphereLight("#fff4e8", "#15120f", 1.15));
  const key = new DirectionalLight("#fffaf2", 2.1);
  key.position.set(-50, 70, 120);
  scene.add(key);

  const materials: Material[] = [];
  const geometries: BufferGeometry[] = [];
  const textures: Texture[] = [environment.texture];
  const keep = <T extends Material>(material: T) => (materials.push(material), material);

  const unitBox = new BoxGeometry(1, 1, 1);
  unitBox.translate(0, 0, 0.5); // grows upward from the floor
  const plane = new PlaneGeometry(1, 1);
  geometries.push(unitBox, plane);

  const wall = keep(new MeshStandardMaterial({ color: "#ece7dd", roughness: 0.62, metalness: 0.04 }));
  const lit = keep(
    // Mostly self-lit, so the top face reads as true Signal and only the sides shade.
    new MeshStandardMaterial({
      color: "#4a1a08",
      emissive: SIGNAL,
      emissiveIntensity: 0.86,
      roughness: 0.6,
      transparent: true,
      toneMapped: false,
    }),
  );
  const base = keep(new MeshStandardMaterial({ color: "#24201b", roughness: 0.9, transparent: true }));
  const lidMaterial = keep(new MeshStandardMaterial({ color: "#2b2620", roughness: 0.7, transparent: true }));
  const pick = keep(new MeshBasicMaterial({ visible: false }));

  // tilt (about X) holds spin (about Z) holds the plan. Logo y runs down, so Y = 50 - y.
  const tilt = new Group();
  const spin = new Group();
  tilt.add(spin);
  scene.add(tilt);

  const plate = new Mesh(unitBox, base);
  plate.scale.set(104, 104, 1.2);
  plate.position.z = -1.2;
  spin.add(plate);

  const lid = new Mesh(unitBox, lidMaterial);
  lid.scale.set(90, 90, ROOM_HEIGHT + 1);
  spin.add(lid);

  await yieldToMain();

  const bays = bayOrder.map((id) => {
    const software = id === "software";
    const group = new Group();
    spin.add(group);

    const walls = software ? [] : Array.from({ length: 4 }, () => new Mesh(unitBox, wall));
    walls.forEach((part) => group.add(part));
    const block = software ? new Mesh(unitBox, lit) : null;
    if (block) group.add(block);

    const target = new Mesh(unitBox, pick);
    group.add(target);

    let contents: Group | null = null;
    let contentMaterial: MeshStandardMaterial | null = null;
    if (!software) {
      contents = new Group();
      contentMaterial = keep(new MeshStandardMaterial({ color: DORMANT.clone(), roughness: 0.45, metalness: 0.35 }));
      const items = hardware(id, bayRects[id]);
      const mesh = new InstancedMesh(unitBox, contentMaterial, items.length);
      const matrix = new Matrix4();
      items.forEach(([x, y, z, sx, sy, sz], i) => {
        matrix.compose(new Vector3(x, y, z - sz / 2), new Quaternion(), new Vector3(sx, sy, sz));
        mesh.setMatrixAt(i, matrix);
      });
      contents.add(mesh);
      group.add(contents);
    }

    const texture = labelTexture(LABELS[id], family);
    textures.push(texture);
    const labelMaterial = keep(
      new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }),
    );
    const label = new Mesh(plane, labelMaterial);
    label.scale.set(30, 30 * (112 / 640), 1);
    label.renderOrder = 10;
    group.add(label);

    return { id, group, walls, block, target, contents, contentMaterial, label, labelMaterial };
  });

  const wholeTexture = labelTexture("Your workload", family);
  textures.push(wholeTexture);
  const wholeMaterial = keep(
    new MeshBasicMaterial({ map: wholeTexture, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }),
  );
  const wholeLabel = new Mesh(plane, wholeMaterial);
  wholeLabel.scale.set(34, 34 * (112 / 640), 1);
  wholeLabel.renderOrder = 10;
  spin.add(wholeLabel);

  // State. Targets are what input asks for; the loop eases towards them.
  let heroTime = variant === "hero" ? 0 : HERO_SECONDS;
  let progress = 0;
  let targetProgress = 0;
  let drift = 0;
  let targetDrift = 0;
  const pointer = new Vector2();
  const targetPointer = new Vector2();
  const hover = bayOrder.map(() => 0);
  let hovered = -1;
  let pointerActive = false;
  let visible = true;
  let frame = 0;
  let last = 0;
  let slowFrames = 0;
  const raycaster = new Raycaster();
  const facing = new Quaternion();
  const glowColor = new Color();

  function apply(pose: LitPose) {
    const turn = pose.tilt / 0.92;
    tilt.rotation.x = -pose.tilt - pointer.y * 0.05;
    spin.rotation.z = pose.spin + pointer.x * 0.1 + (variant === "hero" ? drift * 0.35 : 0);
    tilt.position.y = -9 * turn + (variant === "hero" ? drift * 6 : 0);
    base.opacity = turn;
    plate.visible = turn > 0.01;

    // The lid lifts off and fades as the block comes apart.
    lid.visible = pose.lid > 0.01;
    lidMaterial.opacity = pose.lid * pose.lid;
    lid.position.z = (1 - pose.lid) * 28;
    wholeMaterial.opacity = pose.lid;
    wholeLabel.visible = pose.lid > 0.01;
    wholeLabel.position.set(0, 0, ROOM_HEIGHT + 2 + lid.position.z);

    // Labels face the camera whatever the rig's rotation.
    tilt.updateMatrixWorld(true);
    spin.getWorldQuaternion(facing).invert();
    wholeLabel.quaternion.copy(facing);

    pose.bays.forEach((bayPose, i) => {
      const bay = bays[i];
      const [x, y, w, d] = bayPose.rect;
      const cx = x + w / 2 - 50;
      const cy = 50 - (y + d / 2);
      const height = Math.max(0.01, bayPose.height);
      bay.group.position.set(cx, cy, 0);

      if (bay.block) {
        bay.block.scale.set(w, d, height);
        bay.block.visible = bayPose.height > 0.02;
      } else {
        bay.walls.forEach((part) => (part.visible = pose.lid < 0.92));
        const [left, right, top, bottom] = bay.walls;
        left.position.set(-w / 2 + WALL / 2, 0, 0);
        left.scale.set(WALL, d, height);
        right.position.set(w / 2 - WALL / 2, 0, 0);
        right.scale.set(WALL, d, height);
        top.position.set(0, d / 2 - WALL / 2, 0);
        top.scale.set(w - WALL * 2, WALL, height);
        bottom.position.set(0, -d / 2 + WALL / 2, 0);
        bottom.scale.set(w - WALL * 2, WALL, height);
      }
      bay.target.scale.set(w, d, Math.max(height, 2));

      const lift = Math.min(1, bayPose.lift + hover[i] * 0.5);
      if (bay.contents && bay.contentMaterial) {
        bay.contents.visible = height > 3 && pose.lid < 0.5;
        bay.contents.scale.set(1, 1, height / ROOM_HEIGHT);
        bay.contents.position.z = 0.4 + lift * CONTENT_RISE;
        glowColor.copy(DORMANT).lerp(SIGNAL, bayPose.glow);
        bay.contentMaterial.color.copy(glowColor);
        bay.contentMaterial.emissive.copy(SIGNAL).multiplyScalar(bayPose.glow * 0.45);
      }

      const labelHeight = bay.block ? height : height + lift * CONTENT_RISE;
      bay.label.position.set(0, 0, labelHeight + 7);
      bay.label.quaternion.copy(facing);
      bay.labelMaterial.opacity = bayPose.label;
      bay.label.visible = bayPose.label > 0.01;
    });
    lit.opacity = pose.litOpacity;
  }

  const currentPose = () => (variant === "hero" ? heroPose(heroTime) : enginePose(progress));

  function updateHover() {
    if (variant !== "hero" || heroTime < HERO_SECONDS || !pointerActive) {
      hovered = -1;
      return;
    }
    scene.updateMatrixWorld(true);
    raycaster.setFromCamera(targetPointer, camera);
    const hit = raycaster.intersectObjects(bays.map((bay) => bay.target))[0];
    hovered = hit ? bays.findIndex((bay) => bay.target === hit.object) : -1;
  }

  function tick(now: number) {
    frame = 0;
    const delta = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
    last = now;
    let moving = false;

    // A slow GPU gets fewer pixels rather than a stuttering sequence.
    if (delta > 0.04 && ++slowFrames === 12) renderer.setPixelRatio(1);

    const ease = (current: number, target: number, rate: number) => {
      const next = current + (target - current) * (1 - Math.exp(-delta * rate));
      if (Math.abs(target - next) < 0.0006) return target;
      moving = true;
      return next;
    };

    if (heroTime < HERO_SECONDS) {
      heroTime = Math.min(HERO_SECONDS, heroTime + delta);
      moving = true;
    }
    progress = ease(progress, targetProgress, 9);
    drift = ease(drift, targetDrift, 8);
    pointer.x = ease(pointer.x, pointerActive ? targetPointer.x : 0, 5);
    pointer.y = ease(pointer.y, pointerActive ? targetPointer.y : 0, 5);
    hover.forEach((value, i) => (hover[i] = ease(value, i === hovered ? 1 : 0, 10)));

    apply(currentPose());
    renderer.render(scene, camera);

    if (moving && visible) schedule();
    else last = 0;
  }

  // Off-screen, input only updates targets. The scene catches up when it returns.
  function schedule() {
    if (!frame && visible) frame = requestAnimationFrame(tick);
  }

  const contextLost = (event: Event) => {
    event.preventDefault();
    onContextLost();
  };
  canvas.addEventListener("webglcontextlost", contextLost);

  apply(currentPose());
  await yieldToMain();
  await renderer.compileAsync(scene, camera);

  return {
    setProgress(step) {
      targetProgress = step;
      schedule();
    },
    setDrift(amount) {
      targetDrift = amount;
      schedule();
    },
    setPointer(x, y) {
      targetPointer.set(x, y);
      pointerActive = true;
      updateHover();
      schedule();
    },
    clearPointer() {
      pointerActive = false;
      hovered = -1;
      schedule();
    },
    setVisible(next) {
      visible = next;
      if (next) schedule();
    },
    resize(width, height) {
      if (!width || !height) return;
      camera.aspect = width / height;
      const span = Math.max(VIEW[variant], VIEW[variant] / camera.aspect);
      camera.position.z = span / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      apply(currentPose());
      renderer.render(scene, camera);
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", contextLost);
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      spin.traverse((object) => object instanceof InstancedMesh && object.dispose());
      environment.dispose();
      renderer.dispose();
    },
  };
}
