import {
  CatmullRomCurve3,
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
import { handAngles, nyTime } from "@/lib/nyTime";
import { SPOTS, VIEWS, poseOf, project, route, type Pose, type Vec3, type ViewId, type Zone } from "@/lib/house";
import type { SpotifyState } from "@/lib/stats";
import type { Shelved } from "@/lib/shelf";
import { Baker, type Floor } from "./baked";
import { Hand, type Volume } from "./hand";
import { LAMPS, buildLive } from "./scene";
import { makeTv } from "./tv";

// The film look the rooms were lit for: AgX with a little more contrast.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  "vec3 CustomToneMapping( vec3 color ) { return saturate( pow( AgXToneMapping( color ), vec3( 1.22 ) ) * 1.1 ); }",
);

const floorOf = (z: Zone): Floor => (z === "living" ? "down" : "up");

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
  /** What you are looking at and through, in the middle of the uncovered screen. */
  pose(): Pose;
  /** The books on the shelf, which the library page brings with it, and the face
      to letter a cover in when there is no picture of one. */
  shelve(books: Shelved[], font: string): void;
  dispose(): void;
};

/** Heading and tilt: these interpolate through a turn, where vectors would cancel out. */
type Facing = { yaw: number; pitch: number };
const facing = (from: Vector3, to: Vector3): Facing => {
  const d = to.clone().sub(from).normalize();
  return { yaw: Math.atan2(d.x, -d.z), pitch: Math.asin(MathUtils.clamp(d.y, -1, 1)) };
};
const turnTo = (a: number, b: number, t: number) => {
  const d = MathUtils.euclideanModulo(b - a + Math.PI, Math.PI * 2) - Math.PI;
  return a + d * t;
};
const blend = (a: Facing, b: Facing, t: number): Facing => ({
  yaw: turnTo(a.yaw, b.yaw, t),
  pitch: MathUtils.lerp(a.pitch, b.pitch, t),
});
const vec = (v: Vec3) => new Vector3(v[0], v[1], v[2]);

type Walk = {
  curve: CatmullRomCurve3;
  far: boolean;
  seconds: number;
  t: number;
  from: Facing & { fov: number } & Cover;
  to: Facing & { fov: number; zone: Zone };
  done: () => void;
};

/**
 * Draws the house into `host`. A frame is rendered only when something
 * changed: the view, the TV, or the watch, which moves once a second.
 * `labels` are the links the page already placed; they follow the camera.
 */
export function mountHouse(
  host: HTMLElement,
  opts: {
    labels: Map<string, HTMLElement>;
    font: string;
    start: ViewId;
    cover: Cover;
    poster: boolean;
    onLost: () => void;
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
  const tv = makeTv(opts.font, poster);
  const { scene, down, up, watch } = buildLive({ tv: tv.map, onTexture: () => (dirty = true) });
  const groups = { down, up };
  const small = window.matchMedia("(max-width: 1099px), (pointer: coarse)").matches && !poster;
  const baker = new Baker(Math.min(8, renderer.capabilities.getMaxAnisotropy()), small);
  const pmrem = new PMREMGenerator(renderer);
  const envs: WebGLRenderTarget[] = [];
  let disposed = false;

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
      envs.push(none);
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

    // What polished things reflect: the room itself, seen from its middle.
    // Upstairs is two rooms, and each piece reflects the one you are in.
    const from = which === "down" ? [new Vector3(0, 1.3, -0.7)] : [new Vector3(0, 4.3, 5.9), new Vector3(-0.2, 4.3, -1.3)];
    const made: Texture[] = [];
    for (const position of from) {
      const was = { down: down.visible, up: up.visible };
      down.visible = which === "down";
      up.visible = which === "up";
      const env = pmrem.fromScene(scene, 0, 0.05, 60, { size: 256, position });
      down.visible = was.down;
      up.visible = was.up;
      envs.push(env);
      made.push(env.texture);
      await breathe();
      if (disposed) return;
    }
    for (const m of lit) {
      m.envMap = made[0];
      if (made[1]) m.userData.rooms = made;
    }
    floor.visible = shown;
    await compile(false);
  };
  const loading: Partial<Record<Floor, Promise<void>>> = {};
  const loaded = { down: false, up: false };
  const load = (which: Floor) =>
    (loading[which] ??= baker.floor(which, LAMPS[which]).then(async (g) => {
      if (!disposed) await prepare(which, g);
      if (disposed) return;
      loaded[which] = true;
      dirty = true;
    }));
  let room2 = -1;
  /** Upstairs materials reflect whichever of the two rooms you are in. */
  const inRoom = (z: number) => {
    const i = z > 2.3 ? 0 : 1;
    if (i === room2 || !loaded.up) return;
    room2 = i;
    up.traverse((o) => {
      if (o instanceof Mesh && o.material instanceof MeshStandardMaterial && o.material.userData.rooms) o.material.envMap = o.material.userData.rooms[i];
    });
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
  const finish = () => {
    const done = walk?.done;
    walk = null;
    done?.();
  };

  const resize = () => {
    if (!host.clientWidth || !host.clientHeight) return;
    if (w === host.clientWidth && h === host.clientHeight) return;
    w = host.clientWidth;
    h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (!walk) settle();
    dirty = true;
  };
  const first = floorOf(zone);
  load(first)
    .then(() => load(first === "down" ? "up" : "down"))
    .catch(() => !disposed && opts.onLost());
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  settle();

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
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("pointermove", onPointer, { passive: true });

  const at = new Vector3();
  const ahead = new Vector3();
  let last = performance.now();
  let raf = 0;
  let second = -1;
  let ready = false;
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

    const t = nyTime();
    if (Math.floor(t.s) !== second) {
      if (!poster && second >= 0 && Math.floor(t.s) === 0) tv.draw();
      second = Math.floor(t.s);
      const a = handAngles({ ...t, s: second });
      if (poster) watch.setHands(305, 61, 222);
      else watch.setHands(a.hour, a.minute, a.second);
      if (zone === "living") dirty = true;
    }

    if (!walk && (Math.abs(cover.right - shift.right) > 0.5 || Math.abs(cover.bottom - shift.bottom) > 0.5)) {
      const near = reduced.matches || poster ? 1 : 1 - Math.exp(-dt * 5);
      shift = { right: MathUtils.lerp(shift.right, cover.right, near), bottom: MathUtils.lerp(shift.bottom, cover.bottom, near) };
      dirty = true;
    }
    if (walk) {
      walk.t = Math.min(1, walk.t + dt / walk.seconds);
      const e = MathUtils.smoothstep(walk.t, 0, 1);
      walk.curve.getPointAt(e, pos);
      if (walk.far) {
        // look where you are going, then at what you came for
        walk.curve.getPointAt(Math.min(1, e + 0.1), ahead);
        const going = ahead.distanceToSquared(pos) > 1e-4 ? facing(pos, ahead) : walk.to;
        going.pitch *= 0.55;
        face = blend(blend(walk.from, going, MathUtils.smoothstep(e, 0, 0.16)), walk.to, MathUtils.smoothstep(e, 0.72, 0.97));
      } else face = blend(walk.from, walk.to, e);
      camera.fov = MathUtils.lerp(walk.from.fov, walk.to.fov, e);
      shift = {
        right: MathUtils.lerp(walk.from.right, cover.right, e),
        bottom: MathUtils.lerp(walk.from.bottom, cover.bottom, e),
      };
      if (e > 0.5) zone = walk.to.zone;
      dirty = true;
    }
    if (!dirty || !loaded[floorOf(zone)]) return;
    dirty = false;
    // the other floor is only in sight on the stairs
    down.visible = !!walk?.far || floorOf(zone) === "down";
    up.visible = !!walk?.far || floorOf(zone) === "up";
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
    }
    if (!ready) {
      ready = true;
      host.dataset.ready = "true";
    }
    if (walk?.t === 1) {
      finish();
      settle(); // one more frame, which places the new room's labels
    }
  };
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
      finish();
      const here = { ...face, yaw: face.yaw + turned, fov: camera.fov, ...shift };
      turn = turned = 0;
      view = id;
      cover = { ...next };
      if (reduced.matches || poster) {
        shift = { ...cover };
        settle();
        return Promise.resolve();
      }
      const dest = floorOf(VIEWS[id].zone);
      if (!loaded[dest] || !loaded[floorOf(zone)]) {
        // still arriving: wait for the rooms, then go, unless sent elsewhere meanwhile
        return Promise.all([load("down"), load("up")]).then(
          () => (view === id && !disposed ? this.goTo(id, next) : undefined),
          () => undefined,
        );
      }
      const p = poseOf(id, shape());
      const end = vec(p.position);
      const via = route(zone, VIEWS[id].zone).map(vec);
      const points = [pos.clone(), ...via, end].filter((q, i, all) => !i || q.distanceTo(all[i - 1]) > 0.05);
      if (points.length < 2) points.push(end.clone().add(new Vector3(0, 0.0001, 0)));
      const curve = new CatmullRomCurve3(points, false, "centripetal");
      const metres = curve.getLength();
      return new Promise((done) => {
        walk = {
          curve,
          far: via.length > 1,
          seconds: MathUtils.clamp(metres / 3.6, 0.9, 3.4),
          t: 0,
          from: here,
          to: { ...facing(end, vec(p.lookAt)), fov: p.fov, zone: VIEWS[id].zone },
          done,
        };
      });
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
      void tv.show(s).then(() => (dirty = true));
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      finish();
      ro.disconnect();
      zoneEl.removeEventListener("pointerdown", onDown);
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
      tv.map.dispose();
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
