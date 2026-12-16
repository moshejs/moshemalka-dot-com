import {
  type BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from "three";
import type { Shelved } from "@/lib/shelf";
import { drawCover } from "./spines";

/** What the library page tells the house about a book. */
export type Volume = Shelved & { title: string; author: string; color: string; hard: boolean; coverUrl?: string };

type Part = { mesh: Mesh; tris: number[] };
type Lifted = {
  book: Volume;
  group: Group;
  parts: Part[];
  /** 0 on the shelf, 1 in hand. */
  p: number;
  /** How far it leans out under the pointer. */
  h: number;
  cover?: Mesh<PlaneGeometry, MeshBasicMaterial>;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (t: number) => MathUtils.clamp(t, 0, 1);
const TURN = -1.12; // how far round it is held: the cover, with a sliver of spine

/**
 * Takes the real books off the baked shelf. The shelf is one mesh, so a book
 * is found by its connected faces; taking it down blanks those faces and draws
 * the same ones again in a group that can move.
 */
export class Hand {
  private parts = new Map<string, Part[]>();
  private out = new Map<string, Lifted>();
  font = "Georgia, serif";
  private held: Volume | null = null;
  private over: Volume | null = null;
  private ready = false;
  private loader = new TextureLoader().setCrossOrigin("anonymous");
  private textures: Texture[] = [];

  constructor(
    private parent: Object3D,
    private changed: () => void,
  ) {}

  take(b: Volume | null) {
    this.held = b;
    this.changed();
  }
  point(b: Volume | null) {
    if (this.over?.id === b?.id) return;
    this.over = b;
    this.changed();
  }

  /** Sort the shelf's faces into books. Once, the first time one is touched. */
  private sort(books: Shelved[]) {
    this.ready = true;
    const found: Mesh[] = [];
    this.parent.traverse((o) => {
      if (o instanceof Mesh && (o.name === "bookcloth" || o.name === "paper")) found.push(o);
    });
    for (const mesh of found) {
      const geo = mesh.geometry as BufferGeometry;
      const pos = geo.getAttribute("position") as BufferAttribute;
      const idx = geo.getIndex()!;
      const raw = pos.array;
      // vertices are split where the lettering or the shading is, so join them by place
      const seen = new Map<number, number>();
      const root = new Int32Array(pos.count);
      const top = (i: number) => {
        while (root[i] !== i) i = root[i] = root[root[i]];
        return i;
      };
      for (let i = 0; i < pos.count; i++) {
        const key = (raw[i * 4] * 65536 + raw[i * 4 + 1]) * 65536 + raw[i * 4 + 2];
        const first = seen.get(key);
        root[i] = first ?? i;
        if (first === undefined) seen.set(key, i);
      }
      for (let i = 0; i < idx.count; i += 3) {
        const a = top(idx.getX(i));
        for (const j of [1, 2]) root[top(idx.getX(i + j))] = a;
      }
      type Shell = { tris: number[]; lo: number[]; hi: number[] };
      const shells = new Map<number, Shell>();
      for (let i = 0; i < idx.count; i += 3) {
        const r = top(idx.getX(i));
        let s = shells.get(r);
        if (!s) shells.set(r, (s = { tris: [], lo: [9, 9, 9], hi: [-9, -9, -9] }));
        s.tris.push(i);
        for (const j of [0, 1, 2])
          for (const k of [0, 1, 2]) {
            const v = pos.getComponent(idx.getX(i + j), k);
            if (v < s.lo[k]) s.lo[k] = v;
            if (v > s.hi[k]) s.hi[k] = v;
          }
      }
      const origin = mesh.position.toArray();
      for (const s of shells.values()) {
        const mid = [0, 1, 2].map((k) => ((s.lo[k] + s.hi[k]) / 2) * mesh.scale.x + origin[k]);
        const b = books.find((q) => Math.abs(mid[2] - q.z) < 0.004 && Math.abs(mid[1] - q.y - q.h / 2) < 0.02 && Math.abs(mid[0] - q.x - q.d / 2) < 0.03);
        if (!b) continue;
        const list = this.parts.get(b.id) ?? [];
        const same = list.find((p) => p.mesh === mesh);
        if (same) same.tris.push(...s.tris);
        else list.push({ mesh, tris: s.tris });
        this.parts.set(b.id, list);
      }
    }
  }

  /** How many books were matched to faces; for the checks. */
  count(books: Shelved[]) {
    if (!this.ready) this.sort(books);
    return this.parts.size;
  }

  private lift(book: Volume): Lifted | null {
    const there = this.out.get(book.id);
    if (there) return there;
    const parts = this.parts.get(book.id);
    if (!parts) return null;
    const group = new Group();
    const mid = new Vector3(book.x + book.d / 2, book.y + book.h / 2, book.z);
    group.position.copy(mid);
    for (const { mesh, tris } of parts) {
      const geo = mesh.geometry as BufferGeometry;
      const idx = geo.getIndex()!;
      const own = new BufferGeometry();
      own.setIndex(tris.flatMap((i) => [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)]));
      // the attributes are the shelf's own, on the GPU already
      for (const name of Object.keys(geo.attributes)) own.setAttribute(name, geo.attributes[name]);
      const copy = new Mesh(own, mesh.material);
      copy.scale.copy(mesh.scale);
      copy.position.copy(mesh.position).sub(mid);
      copy.frustumCulled = false;
      group.add(copy);
    }
    this.parent.add(group);
    const l: Lifted = { book, group, parts, p: 0, h: 0 };
    this.blank(l, true);
    this.out.set(book.id, l);
    return l;
  }

  private saved = new Map<string, number[][]>();
  private blank({ book, parts }: Lifted, gone: boolean) {
    const was = this.saved.get(book.id);
    const keep: number[][] = [];
    parts.forEach(({ mesh, tris }, n) => {
      const idx = (mesh.geometry as BufferGeometry).getIndex()!;
      const row: number[] = [];
      tris.forEach((i, t) => {
        for (const j of [0, 1, 2]) {
          if (gone) row.push(idx.getX(i + j));
          idx.setX(i + j, gone ? idx.getX(tris[0]) : was![n][t * 3 + j]);
        }
      });
      keep.push(row);
      idx.needsUpdate = true;
    });
    if (gone) this.saved.set(book.id, keep);
    else this.saved.delete(book.id);
  }

  private face(l: Lifted) {
    const { book } = l;
    const map = new CanvasTexture(drawCover(book, this.font));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    this.textures.push(map);
    const m = new Mesh(new PlaneGeometry(book.d - 0.004, book.h), new MeshBasicMaterial({ map }));
    m.position.set(0.001, 0, book.t / 2 + 0.0026);
    l.group.add(m);
    l.cover = m;
    if (!book.coverUrl) return;
    const url = book.coverUrl.includes("openlibrary") ? `${book.coverUrl}?default=false` : book.coverUrl;
    this.loader.load(
      url,
      (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = 8;
        this.textures.push(t);
        m.material.map = t;
        this.changed();
      },
      undefined,
      () => undefined, // the lettered cover stays
    );
  }

  /**
   * Move whatever is off the shelf. `eye` is where you stand, `ahead` the way
   * you face, `fov` the lens and `share` how much of the frame a book may fill.
   * True while anything is still moving.
   */
  step(dt: number, books: Shelved[], eye: Vector3, ahead: Vector3, fov: number, share: number, still: boolean): boolean {
    if ((this.held || this.over) && !this.ready) this.sort(books);
    for (const b of [this.held, this.over]) if (b) this.lift(b);
    let moving = false;
    for (const l of this.out.values()) {
      const { book, group } = l;
      const want = this.held?.id === book.id ? 1 : 0;
      const lean = !want && this.over?.id === book.id ? 1 : 0;
      if (want && !l.cover) this.face(l);
      l.p += (want - l.p) * (still ? 1 : 1 - Math.exp(-dt * (want ? 3.6 : 5)));
      l.h += (lean - l.h) * (still ? 1 : 1 - Math.exp(-dt * 14));
      if (Math.abs(want - l.p) < 0.0015) l.p = want;
      if (Math.abs(lean - l.h) < 0.004) l.h = lean;
      if (l.p !== want || l.h !== lean) moving = true;

      const slide = ease(clamp(l.p / 0.4)); // out of the row first
      const show = ease(clamp((l.p - 0.3) / 0.7)); // then into the hand
      const far = book.h / (share * 2 * Math.tan((fov * Math.PI) / 360));
      const hand = eye.clone().addScaledVector(ahead, far);
      group.position.set(book.x + book.d / 2 - slide * book.d * 1.02 - l.h * 0.028, book.y + book.h / 2, book.z).lerp(hand, show);
      const heading = Math.atan2(ahead.x, -ahead.z) - Math.PI / 2;
      group.rotation.set(0, (TURN - heading) * show, 0);
      // it leaves the shadow of the shelf for the light of the room
      l.cover?.material.color.set("#ffeedd").multiplyScalar(0.25 + 0.75 * show);

      if (l.p === 0 && l.h === 0 && !want && !lean) {
        this.blank(l, false);
        this.parent.remove(group);
        for (const o of group.children) {
          const own = (o as Mesh).geometry as BufferGeometry;
          // disposing would take the shelf's own buffers with it
          if (o !== l.cover) for (const name of Object.keys(own.attributes)) own.deleteAttribute(name);
          own.dispose();
        }
        l.cover?.material.dispose();
        this.out.delete(book.id);
        moving = true; // one more frame, with it back
      }
    }
    return moving;
  }

  dispose() {
    for (const t of this.textures) t.dispose();
  }
}
