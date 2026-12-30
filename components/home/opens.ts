import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  type Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  NormalBlending,
  type Object3D,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  type Texture,
  Vector3,
} from "three";
import type { ViewId } from "@/lib/house";
import { OPENS, OPEN_AT, type Move, type OpenId } from "@/lib/opens";

const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** Where a part is when it is this far open. */
function moved(m: Move, t: number, out: Matrix4) {
  if ("hinge" in m) {
    const [x, y, z] = m.hinge;
    if (m.axis === "y") out.makeRotationY(m.turn * t);
    else out.makeRotationX(m.turn * t);
    return out.multiply(new Matrix4().makeTranslation(-x, -y, -z)).premultiply(new Matrix4().makeTranslation(x, y, z));
  }
  const [x, y, z] = m.slide ?? [0, 0, 0];
  if (!("wide" in m)) return out.makeTranslation(x * t, y * t, z * t);
  // sideways first, so that two cloths never pass through each other
  const back = Math.min(1, t * 6);
  const w = 1 + (m.wide - 1) * t;
  return out.makeScale(w, 1, 1).setPosition(m.from * (1 - w) + x * t, y * back, z * back);
}

/* ── The fondue fork: lying, up, into the pot, out with cheese on, and back ── */
const TIP = new Vector3(-0.005, 0.9355, 4.425);
const LIES = new Vector3(0.05, 0, -0.245).normalize();
const HELD = new Vector3(0.6, 0.68, 0.22).normalize();
const BREAD = new Vector3(-0.0045, 0.9412, 4.422);
type Key = { at: number; tip: Vector3; way: Vector3 };
const DIP: Key[] = [
  { at: 0, tip: TIP, way: LIES },
  { at: 0.18, tip: new Vector3(-0.1, 1.17, 4.36), way: HELD },
  { at: 0.32, tip: new Vector3(-0.165, 1.085, 4.33), way: HELD },
  { at: 0.42, tip: new Vector3(-0.195, 1.085, 4.3), way: HELD },
  { at: 0.5, tip: new Vector3(-0.155, 1.09, 4.28), way: HELD },
  { at: 0.64, tip: new Vector3(-0.15, 1.175, 4.3), way: HELD },
  { at: 0.82, tip: new Vector3(-0.145, 1.18, 4.31), way: HELD },
  { at: 1, tip: TIP, way: LIES },
];
/** When there is cheese on the bread, and when it has been eaten. */
const COATED = 0.4;
const EATEN = 0.8;

const NOISE = `float hash(float n) { return fract(sin(n) * 4375.85453); }
float wave(float x) { float i = floor(x); float f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }`;
const VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const END = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}";

/**
 * Everything in the house that opens. The baked parts and the panes of glass on
 * them are moved in place; flames, water and the fridge's glow are made here.
 * Nothing here draws by itself: step() says whether anything still moves.
 */
export class Openings {
  private parts = new Map<string, { o: Object3D; base: Matrix4 }[]>();
  private how = new Map<OpenId, number>();
  private open = new Set<OpenId>();
  private time = { value: 0 };
  private made: Mesh[] = [];
  private flames: ShaderMaterial;
  private water: ShaderMaterial;
  private ripple: ShaderMaterial;
  private glow: MeshBasicMaterial[] = [];
  private running: Partial<Record<OpenId, Mesh[]>> = {};
  private bread: { m: MeshStandardMaterial; plain: Color }[] = [];
  private cheese = new Color("#ffc23e");

  constructor(down: Group, soft: Texture, private changed: (open: ReadonlySet<OpenId>) => void) {
    for (const o of OPENS) this.how.set(o.id, 0);
    const shader = (body: string, blending: typeof AdditiveBlending | typeof NormalBlending) =>
      new ShaderMaterial({
        uniforms: { time: this.time, on: { value: 0 } },
        vertexShader: VERTEX,
        fragmentShader: `varying vec2 vUv; uniform float time; uniform float on; ${NOISE}\nvoid main() {${body}${END}`,
        blending,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      });
    // teeth of gas round a burner, each breathing a little
    this.flames = shader(
      `float n = vUv.x * 22.0; float tooth = 1.0 - abs(fract(n) - 0.5) * 2.0;
      float tall = on * (0.62 + 0.3 * wave(floor(n) * 7.3 + time * 7.0)) * (0.25 + 0.75 * sqrt(tooth));
      float a = smoothstep(tall, tall * 0.35, vUv.y);
      vec3 c = mix(vec3(0.004, 0.035, 0.34), vec3(0.02, 0.12, 0.5), smoothstep(0.25, 0.0, vUv.y));
      c = mix(c, vec3(0.5, 0.2, 0.06), smoothstep(0.55, 0.95, vUv.y / max(tall, 0.01)) * 0.35);
      gl_FragColor = vec4(c, a * 0.9);`,
      AdditiveBlending,
    );
    this.water = shader(
      `float down = 1.0 - vUv.y; float edge = abs(vUv.x * 2.0 - 1.0);
      float run = wave(down * 9.0 - time * 14.0 + sin(vUv.x * 12.0) * 0.6) * 0.5 + wave(down * 23.0 - time * 21.0) * 0.5;
      gl_FragColor = vec4(mix(vec3(0.42, 0.5, 0.55), vec3(1.0), run * 0.7), step(down, on * 1.02) * (0.34 + 0.3 * run + 0.12 * edge));`,
      NormalBlending,
    );
    this.ripple = shader(
      `float r = length(vUv - 0.5) * 2.0; float ring = 0.5 + 0.5 * sin(r * 26.0 - time * 16.0);
      gl_FragColor = vec4(vec3(0.85, 0.92, 0.95), on * smoothstep(1.0, 0.15, r) * (0.16 + 0.3 * ring));`,
      NormalBlending,
    );
    const put = (id: OpenId | null, m: Mesh, order = 3) => {
      m.renderOrder = order;
      if (id) {
        m.visible = false;
        (this.running[id] ??= []).push(m);
      }
      this.made.push(m);
      down.add(m);
      return m;
    };
    const x = -0.83;
    for (const [bx, bz] of [[x - 0.183, 5.2], [x + 0.183, 5.455]]) {
      for (const [r0, r1, h] of [[0.052, 0.038, 0.034], [0.036, 0.03, 0.026]])
        put("hob", new Mesh(new CylinderGeometry(r0, r1, h, 44, 1, true), this.flames)).position.set(bx, 0.944 + h / 2, bz);
    }
    put("tap", new Mesh(new CylinderGeometry(0.0062, 0.0042, 0.333, 12, 1, true), this.water)).position.set(-2.075, 0.934, 5.395);
    const pool = put("tap", new Mesh(new PlaneGeometry(0.16, 0.16), this.ripple));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(-2.075, 0.7705, 5.395);
    // the light a cold white bulb throws out of an open door, on the floor and in the air
    const shine = (id: OpenId, w: number, h: number, level: number) => {
      const m = new MeshBasicMaterial({ map: soft, color: new Color("#cfe4ff"), blending: AdditiveBlending, transparent: true, opacity: 0, depthWrite: false });
      m.userData = { id, level };
      this.glow.push(m);
      return put(id, new Mesh(new PlaneGeometry(w, h), m), 4);
    };
    const floor = shine("fridge", 1.5, 1.1, 0.3);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-1.35, 0.0125, 4.5);
  }

  /** Take charge of what can move among these: meshes that name a part. */
  add(all: Object3D) {
    all.traverse((o) => {
      const part = o.userData.part as string | undefined;
      if (!part) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
      const list = this.parts.get(part) ?? [];
      list.push({ o, base: o.matrix.clone() });
      this.parts.set(part, list);
      if (part === "bread") {
        const m = (o as Mesh).material as MeshStandardMaterial;
        this.bread.push({ m, plain: m.color.clone() });
      }
    });
    for (const o of OPENS) this.place(o.id);
  }

  is = (id: OpenId) => this.open.has(id);
  /** 0 shut, 1 open. */
  amount = (id: OpenId) => smooth(this.how.get(id)!);

  set(id: OpenId, on: boolean) {
    if (on === this.open.has(id)) return;
    if (on) this.open.add(id);
    else if (id !== "fondue") this.open.delete(id); // the fork goes back by itself
    this.changed(new Set(this.open));
  }

  /** On the way to a view: what has to be open to go there. */
  setOut(view: ViewId) {
    for (const id of OPEN_AT[view] ?? []) this.set(id, true);
    if (view === "balcony") this.set("curtains", false);
  }
  /** There: what can't be used from here shuts behind you. */
  arrive(view: ViewId) {
    for (const o of OPENS) if (!o.stays && !o.from.includes(view)) this.set(o.id, false);
  }

  /** Whether anything moved. `still` is for those who asked for less motion. */
  step(dt: number, still: boolean): boolean {
    let any = false;
    for (const o of OPENS) {
      const was = this.how.get(o.id)!;
      const to = this.open.has(o.id) ? 1 : 0;
      if (was === to) continue;
      any = true;
      let is = still && o.id !== "fondue" ? to : MathUtils.clamp(was + (Math.sign(to - was) * dt) / o.seconds, 0, 1);
      if (o.id === "fondue" && is >= 1) {
        is = 0;
        this.open.delete("fondue");
        this.changed(new Set(this.open));
      }
      this.how.set(o.id, is);
      this.place(o.id, still);
    }
    if (this.how.get("hob")! > 0 || this.how.get("tap")! > 0) {
      if (!still) {
        this.time.value += dt;
        any = true;
      }
    }
    return any;
  }

  private put(part: string, m: Matrix4) {
    for (const { o, base } of this.parts.get(part) ?? []) {
      o.matrix.multiplyMatrices(m, base);
      o.matrixWorldNeedsUpdate = true;
    }
  }

  private place(id: OpenId, still = false) {
    const t = this.amount(id);
    const m = new Matrix4();
    for (const move of OPENS.find((o) => o.id === id)!.moves) this.put(move.part, moved(move, t, m));
    for (const o of this.running[id] ?? []) o.visible = t > 0;
    if (id === "hob") this.flames.uniforms.on.value = t;
    if (id === "tap") this.water.uniforms.on.value = this.ripple.uniforms.on.value = t;
    for (const g of this.glow) if (g.userData.id === id) g.opacity = t * g.userData.level;
    if (id === "fondue") this.dip(this.how.get(id)!, still);
  }

  private dip(now: number, still: boolean) {
    // without motion: simply out of the pot for a while, with the cheese on
    const t = still && now > 0 ? 0.7 : now;
    const next = Math.max(1, DIP.findIndex((k) => k.at >= t));
    const [a, b] = [DIP[next - 1], DIP[next]];
    const e = MathUtils.smoothstep(t, a.at, b.at);
    const way = a.way.clone().lerp(b.way, e).normalize();
    const turn = new Quaternion().setFromUnitVectors(LIES, way);
    const m = new Matrix4()
      .makeTranslation(a.tip.clone().lerp(b.tip, e))
      .multiply(new Matrix4().makeRotationFromQuaternion(turn))
      .multiply(new Matrix4().makeTranslation(TIP.clone().negate()));
    this.put("fork", m);
    // eaten at the end, and another put ready
    const size = t < EATEN - 0.06 ? 1 + 0.22 * MathUtils.smoothstep(t, COATED - 0.05, COATED) : t < 0.97 ? Math.max(0.001, 1.22 * (1 - MathUtils.smoothstep(t, EATEN - 0.06, EATEN))) : MathUtils.smoothstep(t, 0.97, 1);
    this.put("bread", m.multiply(new Matrix4().makeTranslation(BREAD)).multiply(new Matrix4().makeScale(size, size, size)).multiply(new Matrix4().makeTranslation(BREAD.clone().negate())));
    for (const { m: mat, plain } of this.bread) mat.color.copy(plain).lerp(this.cheese, t > COATED && t < 0.9 ? 0.85 : 0);
  }

  dispose() {
    for (const m of this.made) m.geometry.dispose();
    this.flames.dispose();
    this.water.dispose();
    this.ripple.dispose();
    for (const g of this.glow) g.dispose();
  }
}
