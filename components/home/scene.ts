import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DataTexture,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  PointLight,
  Scene,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { innerShare, type Daylight } from "@/lib/daylight";
import { FLOOR2, type Floor } from "@/lib/house";
import { buildWatch, type Watch } from "@/components/watch/scene";
import { BEHIND, type Lamp } from "./baked";
import { City } from "./city";
import { PICTURES, type Picture } from "./pictures";
import { drawGlow, texture } from "./textures";
import type { Tv } from "./tv";

const X = 2.4;
const BACK = -3.2;
const BACK2 = 7.8;
const F = FLOOR2;
const DOOR = { l: -2.05, r: -0.38, top: 2.28 };
/** How bright the den's screens are. */
const SCREEN = 1.2;
const DOOR_MID = (DOOR.l + DOOR.r) / 2;

type Place = [number, number, number];

/** Where the lamps are, for the shine they put on things. */
export const LAMPS: Record<"down" | "up", Lamp[]> = {
  down: [
    { at: [-1.36, 1.66, -1.97], color: "#ffc98e", power: 5 },
    { at: [0.6, 0.78, BACK + 0.26], color: "#ffc98e", power: 1.6 },
    { at: [-0.9, 1.9, 3.1], color: "#ffd2a0", power: 4 },
    { at: [1.72, 2.45, 4.45], color: "#ffd2a0", power: 3 },
  ],
  up: [
    { at: [0.1, F + 2.17, 5.9], color: "#ffd2a0", power: 6 },
    { at: [-1.8, F + 1.12, 7.35], color: "#ffc98e", power: 1.4 },
    { at: [X - 0.26, F + 0.76, -0.35], color: "#ffc98e", power: 2.4 },
    { at: [X - 0.26, F + 0.76, -2.65], color: "#ffc98e", power: 2.4 },
    { at: [0.95, F + 2.1, 2.3], color: "#ffb98a", power: 2 },
  ],
};

/**
 * The live parts of the house: what moves, what comes from the site, and what
 * is outside. The rooms themselves are built in scripts/house and loaded by
 * ./baked. The exact pieces and colours are stand-ins until he confirms them.
 */
export function buildLive(opts: { tv: Tv; onTexture: () => void }) {
  const scene = new Scene();
  scene.background = new Color("#150d12");
  const down = new Group();
  const up = new Group();
  scene.add(down, up);

  const loader = new TextureLoader();
  // what each floor waits for before it is shown; a picture that fails is left dark
  const coming: Record<Floor, Promise<unknown>[]> = { down: [], up: [] };
  const load = (url: string, floor: Floor, use: (t: Texture) => void) =>
    coming[floor].push(
      loader.loadAsync(url).then(
        (t) => {
          t.colorSpace = SRGBColorSpace;
          t.anisotropy = 8;
          use(t);
          opts.onTexture();
        },
        () => {},
      ),
    );
  // from the start, so that a picture arriving builds no shader
  const plain = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  plain.colorSpace = SRGBColorSpace;
  plain.needsUpdate = true;

  /* ── Outside ── */
  // one city for both floors: two of them, one behind the other, flickered on
  // the stairs. Each floor's is as wide and as high as it has always been from
  // where you stand in the living room and the bedroom.
  const city = new City(opts.onTexture);
  const down_ = { spread: 0.9, centre: [-0.085, -0.053] as [number, number] };
  const up_ = { spread: 1.93, centre: [-0.175, -0.06] as [number, number] };
  const far = city.view(90, 50, down_, up_, 0.95);
  far.position.set(DOOR_MID, 3, BACK - 9);
  scene.add(far);
  const den = { spread: 1.4, centre: [-0.4, -0.13] as [number, number] };
  const pane = city.view(0.95, 1.15, den, den, 0.85, true);
  pane.rotation.y = Math.PI;
  pane.position.set(1.55, F + 1.45, BACK2 - 0.004);
  up.add(pane);
  // panes of glass, seen only by what they reflect
  const glass = new MeshStandardMaterial({ color: "#000000", roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false });
  const sheet = (w: number, h: number, at: Place, parent: Group, part?: string, turn = 0) => {
    const m = new Mesh(new PlaneGeometry(w, h), glass);
    m.position.set(...at);
    m.rotation.y = turn;
    if (part) m.userData.part = part; // it goes with its frame; see ./opens
    parent.add(m);
  };
  sheet(DOOR.r - DOOR.l, DOOR.top, [DOOR_MID, F + DOOR.top / 2, BACK - 0.06], up);
  sheet(0.76, 2.1, [-1.6, DOOR.top / 2, BACK - 0.095], down);
  sheet(0.77, 2.1, [-0.83, DOOR.top / 2, BACK - 0.05], down, "balcony");
  sheet(0.44, 1.08, [1.33, F + 1.45, BACK2 - 0.063], up, "sash", Math.PI);
  sheet(0.45, 1.1, [1.79, F + 1.45, BACK2 - 0.03], up, undefined, Math.PI);

  // the ends of the balcony, from the rail back to the wall, which only shows from out there
  const iron = new MeshStandardMaterial({ color: "#151312", roughness: 0.5, metalness: 0.6 });
  const bars = new InstancedMesh(new BoxGeometry(1, 1, 1), iron, 2 * 13);
  const bar = new Matrix4();
  let n = 0;
  for (const x of [DOOR_MID - 1.7, DOOR_MID + 1.7]) {
    const z = BACK - 0.8;
    bars.setMatrixAt(n++, bar.makeScale(0.036, 0.036, 1.32).setPosition(x, 1.04, z));
    bars.setMatrixAt(n++, bar.makeScale(0.02, 0.02, 1.32).setPosition(x, 0.08, z));
    for (let i = 0; i < 11; i++) bars.setMatrixAt(n++, bar.makeScale(0.011, 0.96, 0.011).setPosition(x, 0.56, z - 0.6 + i * 0.12));
  }
  down.add(bars);

  /* ── TV and screens ── */
  const screen = (map: Texture, w: number, h: number, at: Place, turn: number, parent: Object3D, level: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, color: new Color().setScalar(level) }));
    m.position.set(...at);
    m.rotation.y = turn;
    m.translateZ(0.0025);
    parent.add(m);
    return m;
  };
  const set = screen(opts.tv.maps[0], 1.5, 0.845, [1.22, 1.4, BACK + 0.063], 0, down, 1.15);
  opts.tv.wire(set.material);
  const desk = { x: -0.55, y: F + 0.74, z: BACK2 - 0.42 };
  // two of his products, as their front pages are; scripts/den-screens.mjs takes them
  for (const [side, turn, name] of [[1, 0.14, "gamatria"], [-1, -0.14, "hebrabic"]] as const) {
    const m = screen(plain, 0.715, 0.402, [desk.x + side * 0.385, desk.y + 0.36, desk.z + 0.1], Math.PI + turn, up, 0);
    m.translateZ(0.0085);
    load(`/house/wall/screen-${name}.webp`, "up", (t) => {
      m.material.map = t;
      m.material.color.setScalar(SCREEN);
    });
  }

  /* ── The pictures in the frames on the walls; see ./pictures ── */
  const hung: { m: MeshBasicMaterial; level: number; here: boolean; inner: number; floor: Floor }[] = [];
  /** How far the curtains downstairs are drawn. */
  let drawn = 0;
  let hour: Daylight | null = null;
  const LAMPLIT = new Color("#ffe9cf");
  /** How strong the lamps are in a room; see lib/daylight.ts. */
  const lampsAt = (d: Daylight, inner: number) => d.lampLevel + (d.innerLevel - d.lampLevel) * inner;
  /** A picture has no light of its own: lamps in the evening, the window by day. */
  const show = ({ m, level, here, inner, floor }: (typeof hung)[number]) => {
    if (!hour) return;
    const { skyColor } = hour;
    m.color.copy(LAMPLIT).multiplyScalar(lampsAt(hour, inner));
    const sky = 0.34 * (floor === "down" ? 1 - BEHIND * drawn : 1);
    m.color.r += skyColor[0] * sky;
    m.color.g += skyColor[1] * sky;
    m.color.b += skyColor[2] * sky;
    m.color.multiplyScalar(here ? level : level * 0.02);
  };
  const picture = ({ url, w, h, at, turn, lean = 0, level, floor }: Picture, parent: Object3D) => {
    const m = new MeshBasicMaterial({ map: plain });
    const own = { m, level, here: false, inner: innerShare(at[2]), floor };
    hung.push(own);
    const mesh = new Mesh(new PlaneGeometry(w, h), m);
    mesh.position.set(...at);
    mesh.rotation.set(-lean, turn, 0, "YXZ");
    parent.add(mesh);
    load(url, floor, (t) => {
      m.map = t;
      own.here = true;
      show(own);
    });
  };
  for (const p of PICTURES) picture(p, p.floor === "down" ? down : up);

  /* ── The glow around each lamp ── */
  const glowMap = texture(drawGlow());
  const glows: { m: SpriteMaterial; opacity: number; inner: number }[] = [];
  const glow = (at: Place, size: number, opacity: number, parent: Object3D) => {
    const m = new SpriteMaterial({ map: glowMap, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity });
    glows.push({ m, opacity, inner: innerShare(at[2]) });
    const s = new Sprite(m);
    s.scale.setScalar(size);
    s.position.set(...at);
    parent.add(s);
  };
  glow([-1.36, 1.7, -1.9], 1.1, 0.16, down);
  glow([0.6, 0.78, BACK + 0.4], 0.9, 0.2, down);
  glow([0.1, F + 2.17, 5.75], 1.1, 0.16, up);
  for (const z of [-0.35, -2.65]) glow([X - 0.4, F + 0.76, z], 0.8, 0.2, up);

  /* ── The watch on its stand, on the dresser by the bed: the site's own model, unaltered ── */
  const watch: Watch = buildWatch(8);
  const holder = new Group();
  holder.position.set(0.62, F + 0.78, -2.95);
  holder.rotation.y = 0.25;
  const wood = new MeshStandardMaterial({ color: "#5a3a26", roughness: 0.5 });
  const post = new Mesh(new RoundedBoxGeometry(0.07, 0.12, 0.04, 4, 0.012), wood);
  post.position.set(0, 0.067, -0.014);
  post.rotation.x = -0.2;
  const foot = new Mesh(new RoundedBoxGeometry(0.13, 0.014, 0.12, 4, 0.006), wood);
  foot.position.set(0, 0.007, 0.012);
  // the bake doesn't know about it, so it brings its own shade
  const shade = new Mesh(new PlaneGeometry(0.3, 0.28), new MeshBasicMaterial({ color: "#000000", map: glowMap, transparent: true, opacity: 0.75, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(0, 0.0015, 0.008);
  watch.group.scale.setScalar(0.047);
  watch.group.position.set(0, 0.125, 0.022);
  watch.group.rotation.x = -0.2;
  holder.add(shade, foot, post, watch.group);
  up.add(holder);
  // This reaches only the watch: the rooms carry their own light. It hangs in
  // the scene, not upstairs, because shaders are built for a number of lights
  // and hiding a floor would build them all again.
  const key = new PointLight("#ffd9b0", 1.6, 3, 1.6);
  key.position.set(1.0, F + 1.53, -2.2);
  scene.add(key);

  const LAMPLIGHT = new Color("#ffd9b0");
  /** The hour, for everything here; resolves when its view of the city is in. */
  const setLight = (d: Daylight) => {
    hour = d;
    const [r, g, b] = d.skyColor;
    hung.forEach(show);
    for (const { m, opacity, inner } of glows) m.opacity = opacity * lampsAt(d, inner);
    key.color.setRGB(LAMPLIGHT.r * d.lampLevel + r * 0.36, LAMPLIGHT.g * d.lampLevel + g * 0.36, LAMPLIGHT.b * d.lampLevel + b * 0.36);
    return city.setLight(d);
  };
  const draw = (curtains: number) => {
    drawn = curtains;
    hung.forEach(show);
  };
  const dispose = () => {
    city.dispose();
    plain.dispose();
  };
  /** When everything hung on a floor is up. */
  const hungUp = (floor: Floor) => Promise.all(coming[floor]);

  return { scene, down, up, watch, soft: glowMap, setLight, draw, hungUp, cityTextures: () => city.textures(), dispose };
}
