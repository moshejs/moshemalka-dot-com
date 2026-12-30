import {
  CustomToneMapping,
  type Group,
  HalfFloatType,
  Light,
  type Material,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  MeshStandardMaterial,
  NoToneMapping,
  PMREMGenerator,
  Scene,
  ShaderChunk,
  Sprite,
  SRGBColorSpace,
  type Texture,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import { STILL_LIGHT, daylight, mixLight, shiftFor, type Daylight, type Phase } from "@/lib/daylight";
import { handAngles, nyTime } from "@/lib/nyTime";
import { FLOOR2, SPOTS, VIEWS, floorOf, poseOf, project, type Floor, type Pose, type Vec3, type ViewId } from "@/lib/house";
import { OPENS, pick, spotOf, type OpenId } from "@/lib/opens";
import { plan, type Walk as Plan } from "@/lib/walk";
import type { SpotifyState } from "@/lib/stats";
import type { Shelved } from "@/lib/shelf";
import { Baker, BEHIND } from "./baked";
import { Openings } from "./opens";
import { Hand, type Volume } from "./hand";
import { LAMPS, buildLive } from "./scene";
import { makeTv } from "./tv";

// The film look the rooms were lit for: AgX with a little more contrast.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  "vec3 CustomToneMapping( vec3 color ) { return saturate( pow( AgXToneMapping( color ), vec3( 1.22 ) ) * 1.1 ); }",
);

/** Screen space a page's panel covers, in pixels, so the view centres in the rest. */
export type Cover = { right: number; bottom: number };

export type House = {
  /** Walk to a view; resolves on arrival, or when another walk replaces it. */
  goTo(id: ViewId, cover: Cover): Promise<void>;
  /** The panel's size changed without a walk. */
  cover(c: Cover): void;
  /** Put a track on the TV. */
  play(s: SpotifyState): void;
  /** Take a book off the shelf, or put back the one in hand. */
  take(b: Volume | null, cover: Cover): void;
  /** Lean a book out under the pointer. */
  point(b: Volume | null): void;
  /** Open something, or shut it again. */
  open(id: OpenId): void;
  /** What you are looking at and through, in the middle of the uncovered screen. */
  pose(): Pose;
  /** Light the house as in one of the stills; resolves when it is drawn. */
  light(phase: Phase): Promise<void>;
  /** The books on the shelf, which the library page brings with it, and the face
      to letter a cover in when there is no picture of one. */
  shelve(books: Shelved[], font: string): void;
  dispose(): void;
};

/** Heading and tilt. */
type Facing = { yaw: number; pitch: number };
const facing = (from: Vector3, to: Vector3): Facing => {
  const d = to.clone().sub(from).normalize();
  return { yaw: Math.atan2(d.x, -d.z), pitch: Math.asin(MathUtils.clamp(d.y, -1, 1)) };
};
const vec = (v: Vec3) => new Vector3(v[0], v[1], v[2]);

type Walk = { plan: Plan; t: number; from: Cover; done: () => void };

/** How long the light takes from the still's to the hour's own, in seconds. */
const DAWNING = 2.4;
/** The clock is on for this long before the TV turns to the music. */
const CLOCK_FIRST = 1.4;

/**
 * Draws the house into `host`. A frame is rendered only when something
 * changed: the view, the TV, the watch, which moves once a second, or the
 * light, which moves once a minute.
 * `labels` are the links the page already placed; they follow the camera.
 */
export function mountHouse(
  host: HTMLElement,
  opts: {
    labels: Map<string, HTMLElement>;
    /** What is open has changed. */
    onOpen: (open: ReadonlySet<OpenId>) => void;
    /** One of those things was pressed in the room, not on its button. */
    onTouch: (id: OpenId) => void;
    font: string;
    start: ViewId;
    cover: Cover;
    poster: boolean;
    /** The light in the still that this takes over from. */
    phase: Phase;
    onLost: (why?: unknown) => void;
  },
): House {
  const { poster, labels } = opts;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: poster,
    failIfMajorPerformanceCaveat: !poster,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = CustomToneMapping;
  renderer.toneMappingExposure = 1.75;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  let dirty = true;
  const shift_ = shiftFor(window.location.search, Date.now());
  const clock = () => new Date(Date.now() + shift_);
  const tv = makeTv(opts.font, poster, clock);
  const live = buildLive({ tv, onTexture: () => (dirty = true) });
  const { scene, down, up, watch } = live;
  const groups = { down, up };
  const opens = new Openings(down, live.soft, opts.onOpen);
  opens.add(scene);
  const small = window.matchMedia("(max-width: 1099px), (pointer: coarse)").matches && !poster;
  const baker = new Baker(Math.min(8, renderer.capabilities.getMaxAnisotropy()), small);
  const pmrem = new PMREMGenerator(renderer);
  const envs = new Set<WebGLRenderTarget>();
  let disposed = false;

  /* ── The hour ── */
  let hour: Daylight = STILL_LIGHT[opts.phase];
  /** 0 to 1, from one light to the hour's own: from the still's once the house is
      up, and from the light you left when you come back to it. */
  let dawning = poster ? 1 : 0;
  let before = hour;
  const applyLight = (d: Daylight) => {
    hour = d;
    baker.setLight(d);
    for (const f of ["down", "up"] as const) dimReflections(f);
    dirty = true;
    return live.setLight(d);
  };
  const target = () => (poster ? hour : daylight(clock()));
  /** How far apart two lights are, 0 being the same. */
  const apart = (a: Daylight, b: Daylight) =>
    Math.abs(a.lampLevel - b.lampLevel) + Math.max(...a.skyColor.map((v, k) => Math.abs(v - b.skyColor[k]))) / 2;
  /** The clock has moved on: a little, as it does each minute, or a long way,
      where the page was hidden or the computer asleep. */
  const catchUp = () => {
    tv.draw();
    if (dawning < 1) return; // on its way already, to whatever the hour is
    if (apart(target(), hour) < 0.06) return void applyLight(target());
    before = hour;
    dawning = 0;
  };

  // Setting a floor up is heavy, so it goes in short turns between which the
  // page can answer, and shaders compile off the main thread.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  /** Wait, without blocking, until the GPU has done what it was sent. On a first
      visit it is building shaders, and any call made meanwhile would queue behind them. */
  const breathe = () =>
    new Promise<void>((done) => {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const check = () => {
        if (disposed || !fence || gl.isContextLost() || gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) {
          gl.deleteSync(fence);
          done();
        } else setTimeout(check, 8);
      };
      setTimeout(check, 0);
    });
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  let blank: Texture | null = null;

  /** Compile everything as it will be drawn, or as the reflections see it. */
  const compile = async (forReflection: boolean) => {
    const target = forReflection ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null;
    const tone = renderer.toneMapping;
    if (target) renderer.toneMapping = NoToneMapping;
    renderer.setRenderTarget(target);
    const done = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    renderer.toneMapping = tone;
    await done;
    target?.dispose();
  };

  const prepare = async (which: Floor, g: Group) => {
    // the other floor may have just been drawn for the first time
    await new Promise(requestAnimationFrame);
    await breathe();
    const pictures = new Set<Texture>();
    scene.traverse((o) => {
      if (!(o instanceof Mesh || o instanceof Sprite)) return;
      for (const m of [o.material].flat() as (Material & { map?: Texture | null })[]) if (m.map?.image) pictures.add(m.map);
    });
    for (const t of [...live.cityTextures(), ...tv.maps]) pictures.add(t);
    for (const t of [...pictures, ...baker.fresh()]) {
      if (disposed) return;
      renderer.initTexture(t);
      await breathe();
      // the GPU has its copy; a phone can't spare the memory for another
      if (t.image instanceof ImageBitmap) t.image.close();
      if (disposed) return;
    }
    // a black room stands in until the real one is captured, so that swapping
    // them doesn't build every shader again
    if (!blank) {
      const none = pmrem.fromScene(new Scene(), 0, 0.05, 60, { size: 256 });
      envs.add(none);
      blank = none.texture;
      await breathe();
    }
    // everything on the floor, the watch's steel included
    const lit: MeshStandardMaterial[] = [];
    [g, ...groups[which].children].forEach((piece) => piece.traverse((o) => {
      if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return;
      o.material.envMap = blank;
      lit.push(o.material);
    }));
    const floor = groups[which];
    const shown = floor.visible;
    floor.add(g);
    g.updateMatrixWorld(true);
    await compile(true);
    if (disposed) return;

    // Each piece's first draw sends it to the GPU: a few at a time, unseen, and
    // in the real scene, since a shader built for other lights would be no use.
    const tiny = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    const pieces = [...g.children];
    const others = [...scene.children.filter((o) => o !== floor), ...floor.children.filter((o) => o !== g)].filter((o) => !(o instanceof Light));
    for (let i = 0; i < pieces.length; i += 6) {
      const some = new Set(pieces.slice(i, i + 6));
      const was = others.map((o) => o.visible);
      const tone = renderer.toneMapping;
      for (const o of others) o.visible = false;
      for (const o of pieces) {
        o.visible = some.has(o);
        o.frustumCulled = false;
      }
      floor.visible = true;
      renderer.toneMapping = NoToneMapping;
      renderer.setRenderTarget(tiny);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.toneMapping = tone;
      for (const o of pieces) o.visible = o.frustumCulled = true;
      others.forEach((o, n) => (o.visible = was[n]));
      floor.visible = shown;
      await breathe();
      if (disposed) return;
    }
    tiny.dispose();
    surfaces[which] = lit;
    await reflect(which);
    if (disposed) return;
    floor.visible = shown;
    await compile(false);
  };

  /* ── Reflections ── */
  // What polished things reflect: the room itself, seen from its middle. Each
  // floor is two rooms. Upstairs a piece reflects the one you are in; downstairs
  // the front of the house keeps its own, since you see both at once.
  const surfaces: Partial<Record<Floor, MeshStandardMaterial[]>> = {};
  const taken: Partial<Record<Floor, { light: Daylight; strength: number; envs: WebGLRenderTarget[] }>> = {};
  const FRONT = /^(entry|kitchen)-/;
  const strength = (d: Daylight, which: Floor) => 0.02 + d.lampLevel * 0.3 + Math.max(...d.skyColor) * 0.24 * (which === "down" ? 1 - BEHIND * opens.amount("curtains") : 1);
  /** Between takes they fade and brighten with the room. */
  function dimReflections(which: Floor) {
    const t = taken[which];
    if (!t) return;
    const k = strength(hour, which) / t.strength;
    for (const m of surfaces[which]!) m.envMapIntensity = k;
  }
  async function reflect(which: Floor) {
    const light = hour;
    const was = strength(hour, which);
    const from = which === "down" ? [new Vector3(0, 1.3, -0.7), new Vector3(0.9, 1.35, 4.1)] : [new Vector3(0, 4.3, 5.9), new Vector3(-0.2, 4.3, -1.3)];
    const made: WebGLRenderTarget[] = [];
    for (const position of from) {
      const seen = { down: down.visible, up: up.visible };
      down.visible = which === "down";
      up.visible = which === "up";
      // the red balloon dog would be a stain on the black worktop
      const loud = surfaces[which]!.filter((m) => m.name === "kitchen-gloss");
      for (const m of loud) m.visible = false;
      made.push(pmrem.fromScene(scene, 0, 0.05, 60, { size: 256, position }));
      down.visible = seen.down;
      up.visible = seen.up;
      for (const m of loud) m.visible = true;
      await breathe();
      if (disposed) return made.forEach((e) => e.dispose());
    }
    const old = taken[which]?.envs ?? [];
    taken[which] = { light, strength: was, envs: made };
    made.forEach((e) => envs.add(e));
    for (const m of surfaces[which]!) m.envMap = made[which === "down" ? (FRONT.test(m.name) ? 1 : 0) : Math.max(0, room2)].texture;
    for (const e of old) {
      envs.delete(e);
      e.dispose();
    }
    dimReflections(which);
    dirty = true;
  }
  let reflecting = false;
  /** Take them again when the light has moved on, while nothing else is moving. */
  const refresh = () => {
    if (reflecting || walk || dawning < 1) return;
    const which = (["down", "up"] as const).find((f) => {
      const t = loaded[f] && taken[f]?.light;
      if (!t) return false;
      return apart(t, hour) > 0.08 || t.phase !== hour.phase;
    });
    if (!which) return;
    reflecting = true;
    void reflect(which).finally(() => (reflecting = false));
  };
  const loading: Partial<Record<Floor, Promise<void>>> = {};
  const loaded = { down: false, up: false };
  const load = (which: Floor) =>
    (loading[which] ??= Promise.all([baker.floor(which, LAMPS[which]), live.hungUp(which), applyLight(hour)]).then(async ([g]) => {
      if (!disposed) void applyLight(hour); // its lampshades too
      if (!disposed) await prepare(which, g);
      if (disposed) return;
      opens.add(g);
      loaded[which] = true;
      dirty = true;
    }));
  /** The daylight that gets past them. */
  const curtains = () => {
    baker.draw(opens.amount("curtains"));
    live.draw(opens.amount("curtains"));
    dimReflections("down");
  };
  let room2 = -1;
  /** Upstairs materials reflect whichever of the two rooms you are in. */
  const inRoom = (z: number) => {
    const i = z > 2.3 ? 0 : 1;
    if (i === room2 || !loaded.up) return;
    room2 = i;
    for (const m of surfaces.up!) m.envMap = taken.up!.envs[i].texture;
  };

  const camera = new PerspectiveCamera(46, 1, 0.05, 60);
  let view = opts.start;
  let zone = VIEWS[view].zone;
  let cover = { ...opts.cover };
  /** The cover as drawn, which follows a step behind. */
  let shift = { ...cover };
  let books: Shelved[] = [];
  const hand = new Hand(down, () => (dirty = true));
  let walk: Walk | null = null;
  const pos = new Vector3();
  let face: Facing = { yaw: 0, pitch: 0 };
  let w = 0;
  let h = 0;

  const shape = () => (w < h ? "tall" : "wide");
  const settle = () => {
    const p = poseOf(view, shape());
    pos.copy(vec(p.position));
    face = facing(pos, vec(p.lookAt));
    camera.fov = p.fov;
    zone = VIEWS[view].zone;
    dirty = true;
  };
  /** From here to the view, at the speed you already have. */
  const setOut = (done: () => void) => {
    const p = poseOf(view, shape());
    const end = vec(p.position);
    const from = { p: pos.toArray() as Vec3, yaw: face.yaw + turned, pitch: face.pitch, fov: camera.fov };
    const to = { p: p.position, ...facing(end, vec(p.lookAt)), fov: p.fov };
    const on = walk && walk.t < walk.plan.seconds ? walk : null;
    turn = turned = 0;
    walk = {
      plan: plan(from, on ? on.plan.where(on.t) : { room: zone }, to, VIEWS[view].zone, on?.plan.speed(on.t)),
      t: 0,
      from: { ...shift },
      done,
    };
  };
  const finish = () => {
    const done = walk?.done;
    walk = null;
    opens.arrive(view);
    done?.();
  };

  const resize = () => {
    if (!host.clientWidth || !host.clientHeight) return;
    if (w === host.clientWidth && h === host.clientHeight) return;
    w = host.clientWidth;
    h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // a phone turned over mid-walk ends up where its new shape stands
    if (walk) setOut(walk.done);
    else settle();
    dirty = true;
    // resizing wipes the canvas, so it is drawn again before anyone sees it bare
    if (ready) draw(0);
  };
  /* Leaning with the pointer, a few centimetres each way. */
  let px = 0;
  let py = 0;
  let lx = 0;
  let ly = 0;
  /* Dragging turns your head. A phone shows a slice of the room, so it turns further. */
  let turn = 0;
  let turned = 0;
  let grab: number | null = null;
  const zoneEl = host.parentElement ?? host;
  const onDown = (e: PointerEvent) => {
    if (e.button || walk || (e.target as Element).closest("a, button")) return;
    grab = e.clientX;
  };
  /* Pressing a thing in the room is the same as pressing its button. */
  let pressed = [0, 0];
  const under = (e: MouseEvent) => {
    if (walk || !ready || poster || !(e.target instanceof Element) || e.target.closest("a, button, .c-page")) return null;
    const box = canvas.getBoundingClientRect();
    const way = new Vector3(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    return pick(view, camera.position.toArray() as Vec3, way.toArray() as Vec3);
  };
  const onPressed = (e: PointerEvent) => (pressed = [e.clientX, e.clientY]);
  const onTouch = (e: MouseEvent) => {
    if (Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) > 6) return; // a drag
    const o = under(e);
    if (o) opts.onTouch(o.id);
  };
  const onHover = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || grab !== null) return;
    const o = under(e);
    zoneEl.style.cursor = o ? "pointer" : "";
    if (o) zoneEl.dataset.over = o.id;
    else delete zoneEl.dataset.over;
    for (const { id } of OPENS) labels.get(`open-${id}`)?.toggleAttribute("data-over", id === o?.id);
  };
  const onUp = () => (grab = null);
  const onPointer = (e: PointerEvent) => {
    if (grab !== null) {
      const max = w < h ? 0.95 : 0.45;
      turn = MathUtils.clamp(turn - ((e.clientX - grab) / h) * 1.5, -max, max);
      grab = e.clientX;
      return;
    }
    if (e.pointerType !== "mouse" || reduced.matches || poster) return;
    px = (e.clientX / window.innerWidth) * 2 - 1;
    py = (e.clientY / window.innerHeight) * 2 - 1;
  };
  zoneEl.addEventListener("pointerdown", onDown);
  zoneEl.addEventListener("pointerdown", onPressed);
  zoneEl.addEventListener("click", onTouch);
  zoneEl.addEventListener("pointermove", onHover, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("pointermove", onPointer, { passive: true });

  const at = new Vector3();
  const ahead = new Vector3();
  let last = performance.now();
  let raf = 0;
  let second = -1;
  let minute = -1;
  let ready = false;
  /** Seconds since the house took over from the still. */
  let up_ = 0;
  let song: SpotifyState | null = null;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!w) return;

    const k = 1 - Math.exp(-dt * 4);
    const nx = lx + (px - lx) * k;
    const ny = ly + (py - ly) * k;
    if (Math.abs(nx - lx) > 1e-4 || Math.abs(ny - ly) > 1e-4) dirty = true;
    lx = nx;
    ly = ny;
    if (Math.abs(turn - turned) > 1e-4) {
      turned += (turn - turned) * (reduced.matches ? 1 : 1 - Math.exp(-dt * 12));
      dirty = true;
    }

    if (ready) {
      up_ += dt;
      if (dawning < 1) {
        dawning = reduced.matches ? 1 : Math.min(1, dawning + dt / DAWNING);
        void applyLight(mixLight(before, target(), MathUtils.smoothstep(dawning, 0, 1)));
      }
      if (song && up_ > CLOCK_FIRST) {
        void tv.show(song);
        song = null;
      }
      if (tv.step(dt, reduced.matches)) dirty = true;
      const drawn = opens.amount("curtains");
      if (opens.step(dt, reduced.matches || poster)) dirty = true;
      if (opens.amount("curtains") !== drawn) curtains();
      refresh();
    }

    const told = clock();
    if (Math.floor(told.getTime() / 1000) !== second) {
      const t = nyTime(told);
      // not only as the second hand passes twelve: that moment may have been slept through
      const is = Math.floor(told.getTime() / 60_000);
      if (!poster && is !== minute) {
        if (minute >= 0) catchUp();
        minute = is;
      }
      second = Math.floor(told.getTime() / 1000);
      const a = handAngles({ ...t, s: Math.floor(t.s) });
      if (poster) watch.setHands(305, 61, 222);
      else watch.setHands(a.hour, a.minute, a.second);
      if (zone === "bedroom") dirty = true;
    }

    if (!walk && (Math.abs(cover.right - shift.right) > 0.5 || Math.abs(cover.bottom - shift.bottom) > 0.5)) {
      const near = reduced.matches || poster ? 1 : 1 - Math.exp(-dt * 5);
      shift = { right: MathUtils.lerp(shift.right, cover.right, near), bottom: MathUtils.lerp(shift.bottom, cover.bottom, near) };
      dirty = true;
    }
    if (walk) {
      walk.t = Math.min(walk.plan.seconds, walk.t + dt);
      const is = walk.plan.at(walk.t);
      pos.set(...is.p);
      face = { yaw: is.yaw, pitch: is.pitch };
      camera.fov = is.fov;
      const e = walk.plan.progress(walk.t);
      shift = {
        right: MathUtils.lerp(walk.from.right, cover.right, e),
        bottom: MathUtils.lerp(walk.from.bottom, cover.bottom, e),
      };
      dirty = true;
    }
    if (dirty && loaded[floorOf(zone)]) draw(dt);
  };
  function draw(dt: number) {
    dirty = false;
    // the other floor is only in sight on the stairs
    const above = walk ? pos.y > FLOOR2 : floorOf(zone) === "up";
    down.visible = !!walk?.plan.stairs || !above;
    up.visible = !!walk?.plan.stairs || above;
    inRoom(pos.z);

    const yaw = face.yaw + turned;
    at.set(pos.x + Math.cos(yaw) * lx * 0.1, pos.y - ly * 0.05, pos.z + Math.sin(yaw) * lx * 0.1);
    const c = Math.cos(face.pitch);
    ahead.set(at.x + Math.sin(yaw) * c, at.y + Math.sin(face.pitch), at.z - Math.cos(yaw) * c);
    camera.position.copy(at);
    camera.lookAt(ahead);
    if (shift.right || shift.bottom) camera.setViewOffset(w, h, shift.right / 2, shift.bottom / 2, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    if (books.length) {
      const toward = ahead.clone().sub(at);
      const free = (h - shift.bottom) / h;
      if (hand.step(dt, books, at, toward, camera.fov, Math.min(0.52, free * 0.62), reduced.matches)) dirty = true;
    }
    renderer.render(scene, camera);

    if (!walk) {
      const pose: Pose = { position: at.toArray() as unknown as Vec3, lookAt: ahead.toArray() as unknown as Vec3, fov: camera.fov };
      for (const s of SPOTS) {
        const el = labels.get(s.id);
        if (!el || s.room !== view) continue;
        const p = project(s.at, pose);
        el.style.visibility = p ? "" : "hidden";
        if (!p) continue;
        el.style.setProperty("--x", p.x.toFixed(4));
        el.style.setProperty("--y", p.y.toFixed(4));
      }
      for (const o of OPENS) {
        const el = labels.get(`open-${o.id}`);
        if (!el) continue;
        const p = project(spotOf(o, view), pose);
        // unlike a label it doesn't wait at the edge: turn, and it is there
        // but for the few that do; see lib/opens.ts
        const edge = w / h / 2 - 30 / h;
        const past = !!p && !!o.up?.waits && !o.from.includes(view) && w < h && Math.abs(p.x) > edge;
        if (past) p.x = Math.sign(p.x) * edge;
        el.toggleAttribute("data-past", past);
        const in_ = p && Math.abs(p.x) < w / h / 2 - 0.02 && Math.abs(p.y) < 0.47;
        el.style.visibility = in_ ? "visible" : "";
        if (!in_) continue;
        el.style.setProperty("--x", p.x.toFixed(4));
        el.style.setProperty("--y", p.y.toFixed(4));
      }
    }
    if (!ready) {
      ready = true;
      host.dataset.ready = "true";
    }
    if (walk && walk.t >= walk.plan.seconds) {
      settle(); // one more frame, which places the new room's labels
      finish();
    }
  }
  const first = floorOf(zone);
  load(first)
    .then(() => load(first === "down" ? "up" : "down"))
    .catch((e) => !disposed && opts.onLost(e));
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  settle();
  opens.setOut(view);
  raf = requestAnimationFrame(frame);

  const onVisibility = () => {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  document.addEventListener("visibilitychange", onVisibility);
  const onLost = (e: Event) => {
    e.preventDefault();
    opts.onLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    goTo(id, next) {
      const going = walk;
      const wasUp = loaded[floorOf(zone)] && ready;
      view = id;
      cover = { ...next };
      opens.setOut(id);
      if (reduced.matches || poster || !wasUp || !loaded[floorOf(VIEWS[id].zone)]) {
        // No walk: those who asked for less motion are simply there. Nor while
        // the house, or that floor of it, is still on its way: its still stands
        // in, and the house comes up behind it already in the right place.
        finish();
        turn = turned = 0;
        shift = { ...cover };
        settle();
        if (!loaded[floorOf(zone)]) {
          ready = false;
          delete host.dataset.ready;
          load(floorOf(zone)).catch((e) => !disposed && opts.onLost(e));
        }
        return Promise.resolve();
      }
      return new Promise((done) => {
        setOut(done);
        going?.done();
      });
    },
    open(id) {
      if (OPENS.find((o) => o.id === id)!.from.includes(view)) opens.set(id, !opens.is(id));
    },
    cover(c) {
      cover = { ...c };
      dirty = true;
    },
    shelve(b, font) {
      books = b;
      hand.font = font;
    },
    take(b, next) {
      cover = { ...next };
      // it is brought to where you stand, not to where you had turned
      if (b) turn = 0;
      hand.take(b);
    },
    point: (b) => hand.point(b),
    pose: () => ({ position: at.toArray() as unknown as Vec3, lookAt: ahead.toArray() as unknown as Vec3, fov: camera.fov }),
    play(s) {
      song = s;
    },
    async light(phase) {
      await applyLight(STILL_LIGHT[phase]);
      for (const f of ["down", "up"] as const) if (loaded[f]) await reflect(f);
      dirty = true;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      finish();
      ro.disconnect();
      zoneEl.removeEventListener("pointerdown", onDown);
      zoneEl.removeEventListener("pointerdown", onPressed);
      zoneEl.removeEventListener("click", onTouch);
      zoneEl.removeEventListener("pointermove", onHover);
      zoneEl.style.cursor = "";
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      for (const el of labels.values()) {
        el.style.removeProperty("--x");
        el.style.removeProperty("--y");
        el.style.visibility = "";
      }
      scene.traverse((o) => {
        if (!(o instanceof Mesh || o instanceof Sprite)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as (Material & { map?: Texture | null; bumpMap?: Texture | null })[]) {
          m.map?.dispose();
          m.bumpMap?.dispose();
          m.dispose();
        }
      });
      watch.dispose();
      tv.dispose();
      live.dispose();
      opens.dispose();
      hand.dispose();
      baker.dispose();
      for (const e of envs) e.dispose();
      pmrem.dispose();
      renderer.dispose();
      delete host.dataset.ready;
      canvas.remove();
    },
  };
}
