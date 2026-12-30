/**
 * The house: rooms, where the camera stands, how it walks between them, and
 * which thing opens which page. Framework-free, so the server can place the
 * labels before any 3D loads and the live scene moves them with the same maths.
 *
 * Metres. x runs across, y up, and the balconies are at -z. Upstairs starts at
 * FLOOR2. Where everything stands: docs/HOUSE-PLAN.md.
 */
export type Vec3 = readonly [number, number, number];
export type Pose = { position: Vec3; lookAt: Vec3; fov: number };

export const FLOOR2 = 2.95;

export type Zone = "entry" | "kitchen" | "living" | "landing" | "den" | "bedroom" | "balcony";
export type RoomId = "entry" | "kitchen" | "living" | "den" | "bedroom";
export type Floor = "down" | "up";

export const floorOf = (z: Zone): Floor => (z === "landing" || z === "den" || z === "bedroom" ? "up" : "down");

export type ViewId =
  | RoomId
  | "tv"
  | "shelf"
  | "library"
  | "chess"
  | "watch"
  | "desk"
  | "screens"
  | "gallery"
  | "bed"
  | "stand"
  | "door"
  | "pot"
  | "fridge"
  | "stove"
  | "balcony";

type View = { zone: Zone; room: RoomId; position: Vec3; lookAt: Vec3; fov: number; tall?: Partial<Pose> };

export const VIEWS: Record<ViewId, View> = {
  // standing in a room
  living: {
    zone: "living",
    room: "living",
    position: [0.1, 1.52, 3.3],
    lookAt: [0, 1.18, -3.2],
    fov: 46,
    // a phone sees the end of the sofa, the table, the plant and the TV from back here
    tall: { position: [-0.1, 1.58, 3.75], lookAt: [-0.62, 0.98, -3.2], fov: 70 },
  },
  // the front of the same floor, behind where the living room is seen from
  entry: {
    zone: "entry",
    room: "entry",
    position: [0.6, 1.52, 3.0],
    lookAt: [1.8, 1.2, 5.7],
    fov: 50,
    // a phone is too narrow for the whole hall: half the door, and the wall with the picture
    tall: { position: [0.85, 1.54, 2.75], lookAt: [2.25, 1.25, 5.6], fov: 62 },
  },
  kitchen: {
    zone: "kitchen",
    room: "kitchen",
    position: [0.95, 1.6, 3.0],
    lookAt: [-0.85, 1.12, 5.5],
    fov: 52,
    tall: { position: [0.85, 1.6, 2.8], lookAt: [-0.2, 1.08, 5.5], fov: 66 },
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
    position: [0.95, 4.5, 0.2],
    lookAt: [-0.86, 3.9, -3.2],
    fov: 56,
    tall: { lookAt: [0.2, 3.8, -3.2], fov: 66 },
  },
  // standing at a thing
  tv: { zone: "living", room: "living", position: [1.2, 1.42, 0], lookAt: [1.3, 1.25, -3.2], fov: 46, tall: { position: [1.1, 1.45, 0.15], lookAt: [1.3, 1.36, -3.2], fov: 62 } },
  shelf: { zone: "living", room: "living", position: [0.1, 1.35, -1.75], lookAt: [2.3, 1.08, -2.0], fov: 50 },
  // the same shelf with nothing beside it: close enough to read the spines
  library: {
    zone: "living",
    room: "living",
    position: [0.12, 1.2, -1.97],
    lookAt: [2.3, 0.9, -1.97],
    fov: 50,
    tall: { position: [0.62, 1.2, -2.36], lookAt: [2.3, 0.84, -2.36], fov: 62 },
  },
  chess: { zone: "living", room: "living", position: [-0.2, 1.02, 0.12], lookAt: [-0.46, 0.42, -0.78], fov: 42 },
  desk: { zone: "den", room: "den", position: [-0.5, 4.42, 5.1], lookAt: [-0.55, 3.95, 7.8], fov: 48, tall: { position: [-0.5, 4.42, 4.6], lookAt: [-0.55, 4.0, 7.8], fov: 68 } },
  // the one by the microphone, whole
  screens: { zone: "den", room: "den", position: [-0.3, 4.3, 6.2], lookAt: [-0.07, 4.06, 7.5], fov: 54, tall: { position: [-0.32, 4.3, 5.95], fov: 66 } },
  gallery: { zone: "den", room: "den", position: [1.35, 4.45, 5.9], lookAt: [-2.4, 4.38, 6.02], fov: 54, tall: { fov: 68 } },
  bed: { zone: "bedroom", room: "bedroom", position: [-1.25, 4.5, -0.3], lookAt: [1.5, 3.6, -1.5], fov: 48 },
  watch: { zone: "bedroom", room: "bedroom", position: [0.76, 3.953, -2.32], lookAt: [0.62, 3.853, -2.95], fov: 34 },
  stand: { zone: "bedroom", room: "bedroom", position: [-0.3, 4.45, -0.35], lookAt: [-1.68, 3.78, -1.05], fov: 48 },
  door: { zone: "entry", room: "entry", position: [1.3, 1.5, 3.5], lookAt: [1.74, 1.2, 5.7], fov: 50 },
  pot: { zone: "kitchen", room: "kitchen", position: [0.1, 1.44, 3.4], lookAt: [-0.17, 1.0, 4.3], fov: 44 },
  // using the kitchen: before the open fridge, and at the stove with the sink beside it
  fridge: { zone: "kitchen", room: "kitchen", position: [-0.55, 1.42, 3.7], lookAt: [-1.72, 0.92, 4.78], fov: 60, tall: { position: [-0.5, 1.45, 3.6], lookAt: [-1.8, 0.88, 4.62], fov: 68 } },
  stove: { zone: "kitchen", room: "kitchen", position: [-0.85, 1.52, 3.92], lookAt: [-1.08, 0.98, 5.4], fov: 64, tall: { position: [-0.86, 1.52, 3.75], lookAt: [-0.95, 0.98, 5.4], fov: 74 } },
  // out of the living room door, at the rail
  balcony: { zone: "balcony", room: "living", position: [-0.8, 1.56, -3.55], lookAt: [-0.7, 0.35, -12], fov: 56, tall: { fov: 66 } },
};

export function poseOf(id: ViewId, shape: "wide" | "tall"): Pose {
  const { position, lookAt, fov, tall } = VIEWS[id];
  if (shape === "wide") return { position, lookAt, fov };
  // a phone is narrow, so it stands back by opening the lens
  return { position, lookAt, fov: Math.min(66, fov + 14), ...tall };
}

/** Whether a thing opens a site of its own, not a page of the house. */
export const leaves = (href: string) => href.startsWith("https://");

/** Places to stand inside a room, by the part after the #, and what is said there. */
export const STANDS: { id: ViewId; href: string; line: string; back: { name: string; href: string } }[] = [
  { id: "balcony", href: "/#balcony", line: "The balcony.", back: { name: "Back inside", href: "/" } },
  { id: "fridge", href: "/#fridge", line: "The fridge.", back: { name: "Back to the kitchen", href: "/#kitchen" } },
  { id: "stove", href: "/#stove", line: "The stove.", back: { name: "Back to the kitchen", href: "/#kitchen" } },
  { id: "pot", href: "/#fondue", line: "The fondue pot.", back: { name: "Back to the kitchen", href: "/#kitchen" } },
];

export const ROOMS: { id: RoomId; name: string; href: string; line: string }[] = [
  { id: "entry", name: "Front door", href: "/#entry", line: "The front door. Say hello." },
  { id: "living", name: "Living room", href: "/", line: "Come in. This is what I read, play, study and build." },
  { id: "kitchen", name: "Kitchen", href: "/#kitchen", line: "The kitchen." },
  { id: "den", name: "Den", href: "/#den", line: "The den. What I do for work, what I’ve built, and where I’ve been." },
  { id: "bedroom", name: "Bedroom", href: "/#bedroom", line: "The bedroom. Only for sleep, and this is how much I get." },
];

/** The bookshelf with nothing beside it, where you take the books down. */
export const LIBRARY = "/study";

/** The room switcher, in order. */
export const DOORS = [
  { name: "Front door", href: "/#entry", room: "entry" },
  { name: "Living room", href: "/", room: "living" },
  { name: "Kitchen", href: "/#kitchen", room: "kitchen" },
  { name: "Library", href: LIBRARY, room: "library" },
  { name: "Den", href: "/#den", room: "den" },
  { name: "Bedroom", href: "/#bedroom", room: "bedroom" },
] as const;

export type Spot = {
  /** The view it is seen from, where it has one of its own. */
  id: ViewId | "stairs" | "letter";
  room: RoomId;
  title: string;
  /** The thing itself. */
  object: string;
  /** A page beside the view; or, with https, a site of its own in a new tab. */
  href: string;
  /** Where the label points. */
  at: Vec3;
};

export const SPOTS: Spot[] = [
  { id: "tv", room: "living", object: "The TV", title: "Music", href: "/music", at: [1.3, 1.88, -3.1] },
  { id: "library", room: "living", object: "The bookshelf", title: "Library", href: LIBRARY, at: [2.1, 0.9, -1.9] },
  { id: "chess", room: "living", object: "The chessboard", title: "Life", href: "/life", at: [-0.4, 0.52, -0.82] },
  { id: "stairs", room: "living", object: "Upstairs, in the den", title: "Work & projects", href: "/#den", at: [1.5, 0.62, 0.1] },
  { id: "balcony", room: "living", object: "Step outside", title: "Balcony", href: "/#balcony", at: [-0.93, 1.72, -3.2] },
  { id: "desk", room: "den", object: "The desk", title: "Work", href: "/work", at: [-1.2, 3.74, 7.1] },
  { id: "screens", room: "den", object: "The screens", title: "Projects", href: "/projects", at: [-0.55, 4.34, 7.5] },
  { id: "gallery", room: "den", object: "The photo wall", title: "Places", href: "/places", at: [-2.38, 4.3, 6.5] },
  { id: "bed", room: "bedroom", object: "The bed", title: "Sleep", href: "/now", at: [0.75, 3.62, -1.3] },
  { id: "watch", room: "bedroom", object: "The watch", title: "Things", href: "/life#things", at: [0.62, 3.968, -2.95] },
  { id: "stand", room: "bedroom", object: "The suit stand", title: "Wardrobe", href: "/life#wardrobe", at: [-1.51, 4.22, -1.02] },
  { id: "door", room: "entry", object: "The front door", title: "Contact", href: "/contact", at: [1.72, 1.36, 5.62] },
  { id: "pot", room: "kitchen", object: "The fondue pot", title: "At home", href: "/life#home", at: [-0.17, 1.2, 4.3] },
  // named for what it is, not where it goes: the surprise is the point
  { id: "letter", room: "kitchen", object: "From two libertines", title: "A love letter", href: "https://casanova.quentin.software", at: [0.121, 0.945, 4.33] },
];

const HASH_ROOMS: Record<string, ViewId> = {
  "#entry": "entry",
  "#kitchen": "kitchen",
  "#den": "den",
  "#bedroom": "bedroom",
  ...Object.fromEntries(STANDS.map((s) => [s.href.slice(1), s.id])),
};
/** Parts of /life that are about a thing in the house; the rest is seen from the chessboard. */
const LIFE_THINGS: Record<string, ViewId> = { "#things": "watch", "#home": "pot", "#wardrobe": "stand" };

/** Which view a URL is seen from; null for pages outside the house. */
export function viewFor(path: string, hash: string): ViewId | null {
  switch (path) {
    case "/":
      return HASH_ROOMS[hash] ?? "living";
    case "/music":
      return "tv";
    case "/books":
      return "shelf";
    case "/work":
      return "desk";
    case "/projects":
      return "screens";
    case "/places":
      return "gallery";
    case LIBRARY:
      return "library";
    case "/now":
      return "bed";
    case "/life":
      return LIFE_THINGS[hash] ?? "chess";
    case "/contact":
      return "door";
    default:
      return null;
  }
}

/** The way from each zone to the one nearer the landing, in walking order. The
    front of the house is reached between the stairs and the stools, so both
    ways round pass the one clear spot at the end of the counter. */
const TOWARD_LANDING: Partial<Record<Zone, { next: Zone; via: Vec3[] }>> = {
  entry: { next: "living", via: [[0.95, 1.54, 2.7]] },
  kitchen: { next: "living", via: [[0.7, 1.54, 2.75]] },
  balcony: { next: "living", via: [[-0.93, 1.55, -3.3], [-0.93, 1.54, -2.5]] },
  living: { next: "landing", via: [[0.8, 1.54, -0.9], [1.72, 1.6, -1.15], [1.94, 1.74, -0.4], [1.94, 4.4, 3.1], [1.6, 4.5, 3.8]] },
  den: { next: "landing", via: [[0.95, 4.5, 4.45], [1.0, 4.5, 3.85]] },
  bedroom: { next: "landing", via: [[0.95, 4.5, 0.5], [0.95, 4.5, 3.2]] },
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
