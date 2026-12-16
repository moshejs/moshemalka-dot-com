import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  PointLight,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FLOOR2 } from "@/lib/house";
import { buildWatch, type Watch } from "@/components/watch/scene";
import type { Lamp } from "./baked";
import { drawCode, drawGlow, texture } from "./textures";

const X = 2.4;
const BACK = -3.2;
const BACK2 = 7.8;
const F = FLOOR2;
const DOOR = { l: -2.05, r: -0.38, top: 2.28 };
const DOOR_MID = (DOOR.l + DOOR.r) / 2;

type Place = [number, number, number];

/** Where the lamps are, for the shine they put on things. */
export const LAMPS: Record<"down" | "up", Lamp[]> = {
  down: [
    { at: [-1.36, 1.66, -1.97], color: "#ffc98e", power: 5 },
    { at: [0.6, 0.78, BACK + 0.26], color: "#ffc98e", power: 1.6 },
    { at: [-0.9, 1.9, 3.1], color: "#ffd2a0", power: 4 },
    { at: [1.9, 1.75, -1.97], color: "#ffd2a0", power: 0.8 },
  ],
  up: [
    { at: [0.1, F + 2.17, 5.9], color: "#ffd2a0", power: 6 },
    { at: [-1.35, F + 1.12, BACK2 - 0.68], color: "#ffc98e", power: 1.4 },
    { at: [X - 0.26, F + 0.76, -0.35], color: "#ffc98e", power: 2.4 },
    { at: [X - 0.26, F + 0.76, -2.65], color: "#ffc98e", power: 2.4 },
  ],
};

/**
 * The live parts of the house: what moves, what comes from the site, and what
 * is outside. The rooms themselves are built in scripts/house and loaded by
 * ./baked. The exact pieces and colours are stand-ins until he confirms them.
 */
export function buildLive(opts: { tv: Texture; onTexture: () => void }) {
  const scene = new Scene();
  scene.background = new Color("#150d12");
  const down = new Group();
  const up = new Group();
  const outside = new Group();
  scene.add(down, up, outside);

  const loader = new TextureLoader();
  const load = (url: string, use: (t: Texture) => void) =>
    loader.load(url, (t) => {
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      use(t);
      opts.onTexture();
    });

  /* ── Outside ── */
  // each floor looks out on its own, sized so the skyline sits at eye level
  const cityMat = new MeshBasicMaterial({ color: "#241a35" });
  for (const [g, w, horizon] of [[down, 14, 0.7], [up, 24, F + 0.8]] as const) {
    const h = (w * 2) / 3;
    const city = new Mesh(new PlaneGeometry(w, h), cityMat);
    city.position.set(DOOR_MID, horizon + h * 0.255, BACK - 9);
    g.add(city);
  }
  const paneMat = new MeshBasicMaterial({ color: "#241a35" });
  const pane = new Mesh(new PlaneGeometry(0.95, 1.15), paneMat);
  pane.rotation.y = Math.PI;
  pane.position.set(1.55, F + 1.45, BACK2 - 0.004);
  up.add(pane);
  load("/house/city.webp", (t) => {
    cityMat.map = t;
    cityMat.color.setScalar(0.95);
    cityMat.needsUpdate = true;
    const part = t.clone();
    part.repeat.set(0.2, 0.36);
    part.offset.set(0.56, 0.16);
    paneMat.map = part;
    paneMat.color.setScalar(0.85);
    paneMat.needsUpdate = true;
  });
  // panes of glass, seen only by what they reflect
  const glass = new MeshStandardMaterial({ color: "#000000", roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false });
  for (const [g, y] of [[down, 0], [up, F]] as const) {
    const m = new Mesh(new PlaneGeometry(DOOR.r - DOOR.l, DOOR.top), glass);
    m.position.set(DOOR_MID, y + DOOR.top / 2, BACK - 0.06);
    g.add(m);
  }

  /* ── TV and screens ── */
  const screen = (map: Texture, w: number, h: number, at: Place, turn: number, parent: Object3D, level: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, color: new Color().setScalar(level) }));
    m.position.set(...at);
    m.rotation.y = turn;
    m.translateZ(0.0025);
    parent.add(m);
    return m;
  };
  screen(opts.tv, 1.5, 0.845, [1.22, 1.4, BACK + 0.063], 0, down, 1.15);
  const desk = { x: -0.55, y: F + 0.74, z: BACK2 - 0.42 };
  for (const [side, turn, seed] of [[1, 0.14, 31], [-1, -0.14, 58]]) {
    const r = Math.PI + turn;
    const m = screen(texture(drawCode(seed)), 0.715, 0.402, [desk.x + side * 0.385, desk.y + 0.36, desk.z + 0.1], r, up, 1.2);
    m.translateZ(0.0085);
  }

  /* ── His pictures, in the frames on the walls ── */
  const picture = (url: string, w: number, h: number, at: Place, turn: number, parent: Object3D, level: number) => {
    const m = new MeshBasicMaterial({ color: "#1a1512" });
    const mesh = new Mesh(new PlaneGeometry(w, h), m);
    mesh.position.set(...at);
    mesh.rotation.y = turn;
    parent.add(mesh);
    load(url, (t) => {
      m.map = t;
      m.color.set("#ffe9cf").multiplyScalar(level);
      m.needsUpdate = true;
    });
  };
  picture("/moshe.jpg", 0.4, 0.52, [0.08, 1.58, BACK + 0.018], 0, down, 0.85);
  picture("/shevirah/ten-sefirot-800.webp", 1.3, 0.8125, [-X + 0.023, 1.62, -1.2], Math.PI / 2, down, 1.5);
  picture("/shevirah/gates-800.webp", 1, 0.625, [1.15, F + 1.55, BACK + 0.018], 0, up, 1.4);
  ["hub", "four-shells", "gates", "taryag", "sefat-emet", "ten-sefirot"].forEach((n, i) =>
    picture(`/shevirah/${n}-800.webp`, 0.82, 0.5125, [-X + 0.023, F + (i < 3 ? 1.8 : 1.15), 5.06 + (i % 3) * 0.95], Math.PI / 2, up, 1.7),
  );
  // the drawing over the cabinet
  picture("/shevirah/taryag-800.webp", 0.5, 0.68, [-X + 0.023, 1.72, 1.15], Math.PI / 2, down, 1.3);

  /* ── The glow around each lamp ── */
  const glowMap = texture(drawGlow());
  const glow = (at: Place, size: number, opacity: number, parent: Object3D) => {
    const s = new Sprite(new SpriteMaterial({ map: glowMap, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity }));
    s.scale.setScalar(size);
    s.position.set(...at);
    parent.add(s);
  };
  glow([-1.36, 1.7, -1.9], 1.1, 0.16, down);
  glow([0.6, 0.78, BACK + 0.4], 0.9, 0.2, down);
  glow([0.1, F + 2.17, 5.75], 1.1, 0.16, up);
  for (const z of [-0.35, -2.65]) glow([X - 0.4, F + 0.76, z], 0.8, 0.2, up);
  glow([-0.99, F + 0.73, BACK - 0.92], 0.42, 0.7, up);

  /* ── The watch on its stand: the site's own model, unaltered ── */
  const watch: Watch = buildWatch(8);
  const holder = new Group();
  holder.position.set(-1.64, 0.9975, 0.4);
  holder.rotation.y = 0.5;
  const post = new Mesh(new RoundedBoxGeometry(0.07, 0.1, 0.04, 4, 0.012), new MeshStandardMaterial({ color: "#5a3a26", roughness: 0.5 }));
  post.position.set(0, 0.075, -0.012);
  post.rotation.x = -0.2;
  watch.group.scale.setScalar(0.047);
  watch.group.position.set(0, 0.125, 0.022);
  watch.group.rotation.x = -0.2;
  holder.add(post, watch.group);
  down.add(holder);
  // This reaches only the watch: the rooms carry their own light. It hangs in
  // the scene, not downstairs, because shaders are built for a number of lights
  // and hiding a floor would build them all again.
  const key = new PointLight("#ffd9b0", 1.6, 3, 1.6);
  key.position.set(-1.2, 1.75, 1.15);
  scene.add(key);

  /* ── The ten sefirot, as stars over the city ── */
  const tree: [number, number][] = [
    [0, 4], [1, 3.3], [-1, 3.3], [1, 2.2], [-1, 2.2], [0, 1.65], [1, 1.05], [-1, 1.05], [0, 0.5], [0, -0.35],
  ];
  const paths = [
    [0, 1], [0, 2], [0, 5], [1, 2], [1, 3], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5], [3, 6],
    [4, 5], [4, 7], [5, 6], [5, 7], [5, 8], [6, 7], [6, 8], [6, 9], [7, 8], [7, 9], [8, 9],
  ];
  const star = (i: number) => new Vector3(-1.75 + tree[i][0] * 0.72, F + 2.0 + tree[i][1] * 0.56, BACK - 6.6);
  const line = new MeshBasicMaterial({ color: "#ffe9c9", transparent: true, opacity: 0.42 });
  for (const [a, b] of paths) {
    const from = star(a);
    const to = star(b);
    const m = new Mesh(new CylinderGeometry(0.006, 0.006, from.distanceTo(to), 5), line);
    m.position.copy(from).add(to).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
    outside.add(m);
  }
  const point = new MeshBasicMaterial({ color: new Color("#fff8ea").multiplyScalar(2) });
  tree.forEach((_, i) => {
    const at = star(i);
    const m = new Mesh(new SphereGeometry(0.045, 16, 12), point);
    m.position.copy(at);
    outside.add(m);
    glow([at.x, at.y, at.z], 0.62, 0.8, outside);
  });

  return { scene, down, up, watch };
}
