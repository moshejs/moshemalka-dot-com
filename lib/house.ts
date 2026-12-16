/**
 * The house: rooms, where the camera stands, how it walks between them, and
 * which thing opens which page. Framework-free, so the server can place the
 * labels before any 3D loads and the live scene moves them with the same maths.
 *
 * Metres. x runs across, y up, and the balconies are at -z. Upstairs starts at
 * FLOOR2.
 */
export type Vec3 = readonly [number, number, number];
export type Pose = { position: Vec3; lookAt: Vec3; fov: number };

export const FLOOR2 = 2.95;

export type Zone = "living" | "landing" | "den" | "bedroom" | "terrace";
export type RoomId = "living" | "den" | "bedroom";
export type ViewId =
  | RoomId
  | "tv"
  | "shelf"
  | "chess"
  | "watch"
  | "balcony"
  | "desk"
  | "gallery"
  | "bed"
  | "terrace";

type View = { zone: Zone; room: RoomId; position: Vec3; lookAt: Vec3; fov: number; tall?: Partial<Pose> };

export const VIEWS: Record<ViewId, View> = {
  // standing in a room
  living: {
    zone: "living",
    room: "living",
    position: [0.1, 1.52, 3.3],
    lookAt: [0, 1.18, -3.2],
    fov: 46,
    tall: { position: [0.95, 1.56, 3.3], lookAt: [-0.72, 0.92, -3.2], fov: 56 },
  },
  den: {
    zone: "den",
    room: "den",
    position: [0.95, 4.5, 4.42],
    lookAt: [-0.5, 4.0, 7.8],
    fov: 56,
    tall: { lookAt: [-0.75, 3.8, 7.8], fov: 64 },
  },
  bedroom: {
    zone: "bedroom",
    room: "bedroom",
    position: [0.35, 4.5, 0.3],
    lookAt: [-0.05, 3.95, -3.2],
    fov: 56,
    tall: { lookAt: [-0.6, 3.85, -3.2], fov: 64 },
  },
  // standing at a thing
  tv: { zone: "living", room: "living", position: [1.2, 1.42, 0], lookAt: [1.3, 1.25, -3.2], fov: 46, tall: { position: [1.1, 1.45, 0.15], lookAt: [1.3, 1.36, -3.2], fov: 62 } },
  shelf: { zone: "living", room: "living", position: [0.1, 1.35, -1.75], lookAt: [2.3, 1.08, -2.0], fov: 50 },
  chess: { zone: "living", room: "living", position: [-0.2, 1.02, 0.12], lookAt: [-0.46, 0.42, -0.78], fov: 42 },
  watch: { zone: "living", room: "living", position: [-1.36, 1.22, 0.98], lookAt: [-1.64, 1.12, 0.4], fov: 34 },
  balcony: { zone: "living", room: "living", position: [-0.85, 1.5, -1.35], lookAt: [-1.2, 1.42, -3.6], fov: 48 },
  desk: { zone: "den", room: "den", position: [-0.5, 4.42, 5.1], lookAt: [-0.55, 3.95, 7.8], fov: 48, tall: { position: [-0.5, 4.42, 4.6], lookAt: [-0.55, 4.0, 7.8], fov: 68 } },
  gallery: { zone: "den", room: "den", position: [1.35, 4.45, 5.9], lookAt: [-2.4, 4.38, 6.02], fov: 54, tall: { fov: 68 } },
  bed: { zone: "bedroom", room: "bedroom", position: [-1.25, 4.5, -0.3], lookAt: [1.5, 3.6, -1.5], fov: 48 },
  terrace: { zone: "terrace", room: "bedroom", position: [-1.2, 4.5, -2.05], lookAt: [-1.25, 4.36, -6], fov: 60, tall: { lookAt: [-1.6, 5.0, -6], fov: 68 } },
};

export function poseOf(id: ViewId, shape: "wide" | "tall"): Pose {
  const { position, lookAt, fov, tall } = VIEWS[id];
  if (shape === "wide") return { position, lookAt, fov };
  // a phone is narrow, so it stands back by opening the lens
  return { position, lookAt, fov: Math.min(66, fov + 14), ...tall };
}

export const ROOMS: { id: RoomId; name: string; href: string; line: string }[] = [
  { id: "living", name: "Living room", href: "/", line: "Come in. This is what I read, play, study and build." },
  { id: "den", name: "Den", href: "/#den", line: "The den. What I do for work, and everything I’ve built." },
  { id: "bedroom", name: "Bedroom", href: "/#bedroom", line: "The bedroom. How I sleep, and Kabbalah out on the balcony." },
];

/** The library is a page of its own, through the bookshelf. */
export const LIBRARY = "/study";

/** The room switcher, in order. */
export const DOORS = [
  { name: "Living room", href: "/", room: "living" },
  { name: "Library", href: LIBRARY, room: "library" },
  { name: "Den", href: "/#den", room: "den" },
  { name: "Bedroom", href: "/#bedroom", room: "bedroom" },
] as const;

export type Spot = {
  id: ViewId | "stairs";
  room: RoomId;
  title: string;
  /** The thing itself. */
  object: string;
  href: string;
  /** Where the label points. */
  at: Vec3;
};

export const SPOTS: Spot[] = [
  { id: "balcony", room: "living", object: "The balcony", title: "Places", href: "/life#places", at: [-1.0, 1.7, -3.2] },
  { id: "tv", room: "living", object: "The TV", title: "Music", href: "/music", at: [1.3, 1.88, -3.1] },
  { id: "shelf", room: "living", object: "The bookshelf", title: "Library", href: "/study", at: [2.1, 1.3, -1.9] },
  { id: "chess", room: "living", object: "The chessboard", title: "Life", href: "/life", at: [-0.4, 0.52, -0.82] },
  { id: "watch", room: "living", object: "The watch", title: "Things", href: "/life#things", at: [-1.62, 1.235, 0.42] },
  { id: "stairs", room: "living", object: "The den and bedroom", title: "Upstairs", href: "/#den", at: [1.5, 0.62, 0.1] },
  { id: "desk", room: "den", object: "The desk", title: "Work", href: "/work", at: [-0.55, 4.62, 7.5] },
  { id: "gallery", room: "den", object: "The wall", title: "Projects", href: "/projects", at: [-2.38, 4.3, 6.5] },
  { id: "terrace", room: "bedroom", object: "The balcony", title: "Kabbalah", href: "/kabbalah", at: [-1.2, 4.55, -3.2] },
  { id: "bed", room: "bedroom", object: "The bed", title: "Sleep", href: "/now", at: [1.1, 3.82, -1.5] },
];

/** Which view a URL is seen from; null for pages outside the house. */
export function viewFor(path: string, hash: string): ViewId | null {
  switch (path) {
    case "/":
      return hash === "#den" ? "den" : hash === "#bedroom" ? "bedroom" : "living";
    case "/music":
      return "tv";
    case "/books":
      return "shelf";
    case "/work":
      return "desk";
    case "/projects":
      return "gallery";
    case "/now":
      return "bed";
    case "/kabbalah":
      return "terrace";
    case "/life":
      return hash === "#places" ? "balcony" : hash === "#things" ? "watch" : "chess";
    default:
      return null;
  }
}

/** The way from each zone to the one nearer the landing, in walking order. */
const TOWARD_LANDING: Partial<Record<Zone, { next: Zone; via: Vec3[] }>> = {
  living: { next: "landing", via: [[0.8, 1.54, -0.9], [1.72, 1.6, -1.15], [1.94, 1.74, -0.4], [1.94, 4.4, 3.1], [1.6, 4.5, 3.8]] },
  den: { next: "landing", via: [[0.95, 4.5, 4.45], [1.0, 4.5, 3.85]] },
  bedroom: { next: "landing", via: [[0.95, 4.5, 0.5], [0.95, 4.5, 3.2]] },
  terrace: { next: "bedroom", via: [[-0.7, 4.5, -2.2]] },
};

/** Points to walk through from one zone to another, ends excluded. */
export function route(from: Zone, to: Zone): Vec3[] {
  const chain = (z: Zone) => {
    const zones: Zone[] = [z];
    for (let n = TOWARD_LANDING[z]; n; n = TOWARD_LANDING[n.next]) zones.push(n.next);
    return zones;
  };
  const a = chain(from);
  const b = chain(to);
  const meet = a.find((z) => b.includes(z))!;
  const up = a.slice(0, a.indexOf(meet)).flatMap((z) => TOWARD_LANDING[z]!.via);
  const down = b
    .slice(0, b.indexOf(meet))
    .reverse()
    .flatMap((z) => [...TOWARD_LANDING[z]!.via].reverse());
  return [...up, ...down];
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * Where a point lands on screen, as offsets from the centre in frame heights
 * (x right, y down). Height units hold at any aspect ratio, because the
 * camera's field of view is vertical. Null when the point is behind it.
 */
export function project(p: Vec3, pose: Pose): { x: number; y: number } | null {
  const f = unit(sub(pose.lookAt, pose.position));
  const r = unit(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const v = sub(p, pose.position);
  const depth = dot(v, f);
  if (depth <= 0.05) return null;
  const k = 2 * Math.tan((pose.fov * Math.PI) / 360) * depth;
  return { x: dot(v, r) / k, y: -dot(v, u) / k };
}
