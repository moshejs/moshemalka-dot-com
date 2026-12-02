import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
} from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * The watch: a Rolex Milgauss ref. 116400GV "Z-Blue", modelled to its real
 * proportions from photographs. Smooth polished bezel, Z-Blue sunray dial
 * with the orange minute track, green sapphire crystal, broad lume-filled
 * markers and hands, orange lightning-bolt seconds hand, Oyster bracelet.
 *
 * Units: dial radius is 1. Face lies in XY plane looking down +Z; 12 o'clock is +Y.
 */

const S = 1 / 184; // SVG dial units → scene units
const RAD = Math.PI / 180;

export type Watch = {
  group: Group;
  /** Clockwise degrees from twelve; unwrapped values are fine. */
  setHands(hourDeg: number, minuteDeg: number, secondDeg: number): void;
  /** pull 0..1 = crown pushed in..pulled out to set; spin in degrees. */
  setCrown(pull: number, spinDeg: number): void;
  dispose(): void;
};

function roundedRect(w: number, h: number, r: number): Shape {
  const x = -w / 2;
  const y = -h / 2;
  const s = new Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * The dial print: Z-Blue sunray, the orange minute track with its numeral
 * every five minutes, and the lettering. Markers, coronet and hands are
 * applied on top as real parts.
 */
function drawDial(size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const R = size / 2;
  g.translate(R, R);

  // Z-Blue: a saturated electric blue, darker toward the edge
  const base = g.createRadialGradient(0, 0, 0, 0, 0, R);
  base.addColorStop(0, "#1e7ade");
  base.addColorStop(0.45, "#1563c6");
  base.addColorStop(0.85, "#0d47a2");
  base.addColorStop(1, "#092f78");
  g.fillStyle = base;
  g.fillRect(-R, -R, size, size);

  // Fine radial brushing
  let seed = 42;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1800; i++) {
    const a = (i / 1800) * Math.PI * 2;
    const w = 0.0016 + rnd() * 0.003;
    g.fillStyle =
      rnd() > 0.5 ? `rgba(190,225,255,${0.02 + rnd() * 0.05})` : `rgba(0,10,40,${0.02 + rnd() * 0.06})`;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, R, a - w, a + w);
    g.closePath();
    g.fill();
  }

  // Sunray: two bright rays opposite each other, falling off to deep blue between
  if (typeof g.createConicGradient === "function") {
    const sheen = g.createConicGradient(-Math.PI * 0.72, 0, 0);
    const bright = "rgba(120,205,255,0.26)";
    const dark = "rgba(0,8,44,0.36)";
    const none = "rgba(20,80,180,0)";
    [bright, none, dark, none, bright, none, dark, none, bright].forEach((col, i) => sheen.addColorStop(i / 8, col));
    g.fillStyle = sheen;
    g.beginPath();
    g.arc(0, 0, R, 0, Math.PI * 2);
    g.fill();
  }

  const u = R / 184; // draw in SVG dial units
  const ORANGE = "#ff6412";

  // Minute track, all in orange: a tick per minute, and every five minutes
  // a numeral standing between two ticks
  g.strokeStyle = ORANGE;
  g.fillStyle = ORANGE;
  g.lineCap = "butt";
  g.lineWidth = 1.5 * u;
  const tick = (deg: number) => {
    const a = (deg - 90) * RAD;
    g.beginPath();
    g.moveTo(162.5 * u * Math.cos(a), 162.5 * u * Math.sin(a));
    g.lineTo(175.5 * u * Math.cos(a), 175.5 * u * Math.sin(a));
    g.stroke();
  };
  for (let i = 0; i < 60; i++) {
    if (i % 5) tick(i * 6);
    else {
      tick(i * 6 - 3.3);
      tick(i * 6 + 3.3);
    }
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 ${13.5 * u}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  for (let i = 1; i <= 12; i++) {
    g.save();
    g.rotate(i * 30 * RAD);
    g.translate(0, -168.6 * u);
    g.fillText(String(i * 5), 0, 0);
    g.restore();
  }

  // Lettering
  const spaced = (px: number) => {
    (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${px * u}px`;
  };
  const sans = '"Helvetica Neue", Helvetica, Arial, sans-serif';

  g.fillStyle = "#ffffff";
  g.font = `700 ${21 * u}px "Times New Roman", Times, Georgia, serif`;
  spaced(1.6);
  g.fillText("ROLEX", 0, -80 * u);

  g.font = `500 ${8.2 * u}px ${sans}`;
  spaced(0.9);
  g.fillText("OYSTER PERPETUAL", 0, -64 * u);

  g.fillStyle = ORANGE;
  g.font = `500 ${13 * u}px ${sans}`;
  spaced(1.3);
  g.fillText("MILGAUSS", 0, -49.5 * u);

  g.fillStyle = "#ffffff";
  g.font = `500 ${6.6 * u}px ${sans}`;
  spaced(0.7);
  g.fillText("SUPERLATIVE CHRONOMETER", 0, 68 * u);
  g.fillText("OFFICIALLY CERTIFIED", 0, 78.5 * u);

  // SWISS and MADE either side of the six o'clock marker, just inside the track
  g.font = `500 ${4.4 * u}px ${sans}`;
  spaced(0.5);
  for (const [word, deg] of [
    ["SWISS", 9],
    ["MADE", -9],
  ] as const) {
    g.save();
    g.rotate(deg * RAD);
    g.translate(0, 157 * u);
    g.fillText(word, 0, 0);
    g.restore();
  }

  return c;
}

/* ── Real dimensions (Rolex Milgauss 116400GV) ─────────────────
   The dial opening is 29.5mm across and has radius 1 here, so one
   millimetre is 1/14.75. The watch is 40mm wide, 48mm lug to lug and
   13.1mm thick: the movement sits inside a second, soft-iron case (the
   magnetic shield), which is why it is deeper than other Oysters. */
const MM = 1 / 14.75;
const CASE_R = 20 * MM;
const LUG_TIP_Y = 24 * MM;
const LUG_IN_X = 10 * MM; // 20mm between the lugs
const LUG_OUT_X = 13.6 * MM;
const Z_TOP = 0.8 * MM; // top of the middle case, where the bezel sits
const Z_BOT = -5.0 * MM; // underside of the middle case
const Z_BACK = -9.0 * MM; // bottom of the caseback
const Z_CRYSTAL = 4.1 * MM; // top of the crystal: 13.1mm above the caseback

// The lugs fall away toward the wrist as they leave the case, and thin out.
const lugT = (y: number) => Math.min(1.1, Math.max(0, (Math.abs(y) - 0.6) / (LUG_TIP_Y - 0.6)));
const lugTop = (y: number) => Z_TOP - 0.3 * Math.pow(lugT(y), 1.5);
const lugBottom = (y: number) => Z_BOT - 0.1 * Math.pow(lugT(y), 1.5);
/** Height of the bracelet's top face between the lugs, at distance y from centre. */
const linkTop = (y: number) => lugTop(y) - 0.025;
/** The flanks are convex: widest at mid-height, tucking in more underneath. u is 0 at the bottom, 1 at the top. */
const flankInset = (u: number) => (u > 0.5 ? 0.012 : 0.05) * (2 * u - 1) ** 2;

/**
 * Smooth shading with hard edges kept where faces meet at more than `angle`.
 * toCreasedNormals treats points closer than 0.01 as one, which at this scale
 * (the dial has radius 1) would fuse small chamfers, so it runs at 100x.
 */
function creased(geo: BufferGeometry, angle: number): BufferGeometry {
  geo.scale(100, 100, 100);
  const out = toCreasedNormals(geo, angle);
  out.scale(0.01, 0.01, 0.01);
  if (out !== geo) geo.dispose();
  return out;
}

const polar = (r: number, a: number) => new Vector2(r * Math.cos(a), r * Math.sin(a));
const quad = (a: Vector2, c: Vector2, b: Vector2, t: number) =>
  new Vector2(
    (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
    (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y
  );

/**
 * One lug, lofted from cross-sections taken along its length. Its outer flank
 * leaves the round case on a tangent, so case and lug read as one piece of
 * steel. Group 0 is the top face (brushed), group 1 everything else (polished).
 */
function lugGeometry(sx: number, sy: number): BufferGeometry {
  const TIP_R = 0.07;
  const tip = new Vector2(LUG_OUT_X, LUG_TIP_Y);
  const from = polar(CASE_R, Math.atan2(tip.y, tip.x) - Math.acos(CASE_R / tip.length()));
  const endY = LUG_TIP_Y - TIP_R;

  const ys: number[] = [];
  for (let i = 0; i <= 26; i++) ys.push(from.y + ((endY - from.y) * i) / 26);
  for (let i = 1; i <= 6; i++) ys.push(endY + TIP_R * Math.sin((i / 6) * (Math.PI / 2)));

  const arc = (cx: number, cz: number, r: number, a0: number): [number, number][] =>
    [0, 1, 2, 3, 4].map((i) => {
      const a = (a0 + i * 22.5) * RAD;
      return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
    });
  const section = (y: number): [number, number][] => {
    const q = Math.min(1, Math.max(0, (y - endY) / TIP_R));
    const round = TIP_R * (1 - Math.sqrt(1 - q * q)); // the tip is rounded in plan
    const t = Math.min(1, (y - from.y) / (endY - from.y));
    const xo = from.x + (LUG_OUT_X - from.x) * t + 0.06 * t * (1 - t) - round;
    // inside the case the lug stays clear of the dial opening
    const xi = Math.max(LUG_IN_X, Math.sqrt(Math.max(0, 1.15 ** 2 - y * y))) + round * 0.55;
    const zt = lugTop(y);
    const zb = lugBottom(y);
    const rb = 0.04;
    const rt = 0.012;
    const wall: [number, number][] = [0.25, 0.5, 0.75].map((u) => [xo, zb + rb + (zt - rt - zb - rb) * u]);
    const loop = [
      ...arc(xi + rb, zb + rb, rb, 180),
      ...arc(xo - rb, zb + rb, rb, 270),
      ...wall,
      ...arc(xo - rt, zt - rt, rt, 0),
      ...arc(xi + rt, zt - rt, rt, 90),
    ];
    return loop.map(([x, z]) => {
      const w = (x - xi) / (xo - xi);
      return [x - w * flankInset((z - zb) / (zt - zb)), z];
    });
  };
  const TOP = 17; // the one face of each section that is the lug's top

  const pos: number[] = [];
  let M = 0;
  for (const y of ys) {
    const loop = section(y);
    M = loop.length;
    for (const [x, z] of loop) pos.push(sx * x, sy * y, z);
  }
  const last = (ys.length - 1) * M;
  let cx = 0;
  let cz = 0;
  for (let k = 0; k < M; k++) {
    cx += pos[(last + k) * 3] / M;
    cz += pos[(last + k) * 3 + 2] / M;
  }
  pos.push(cx, sy * LUG_TIP_Y, cz);
  const centre = last + M;

  const top: number[] = [];
  const rest: number[] = [];
  const flip = sx * sy < 0;
  const tri = (list: number[], a: number, b: number, c: number) => (flip ? list.push(a, c, b) : list.push(a, b, c));
  for (let j = 0; j < ys.length - 1; j++) {
    for (let k = 0; k < M; k++) {
      const a = j * M + k;
      const b = j * M + ((k + 1) % M);
      const c = (j + 1) * M + k;
      const d = (j + 1) * M + ((k + 1) % M);
      const list = k === TOP ? top : rest;
      tri(list, a, d, b);
      tri(list, a, c, d);
    }
  }
  for (let k = 0; k < M; k++) tri(rest, last + k, centre, last + ((k + 1) % M));

  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setIndex([...top, ...rest]);
  geo.addGroup(0, top.length, 0);
  geo.addGroup(top.length, rest.length, 1);
  return creased(geo, 0.7);
}

/** Moves each vertex's z; then gives smooth faces hard edges where they meet sharply. */
function reshape(geo: BufferGeometry, z: (x: number, y: number, z: number) => number, crease = 0.6): BufferGeometry {
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) pos.setZ(i, z(pos.getX(i), pos.getY(i), pos.getZ(i)));
  pos.needsUpdate = true;
  return creased(geo, crease);
}

/** The five-pronged Rolex coronet, applied at twelve in place of an hour marker. */
const CORONET: [number, number][] = [
  [-11.5, 126],
  [-6.5, 133],
  [0, 138],
  [6.5, 133],
  [11.5, 126],
];
const coronetXY = (x: number, y: number): [number, number] => [x * 1.45 * S, (115 + (y - 112) * 1.5) * S];
function createCoronetShape(): Shape {
  const shape = new Shape();
  const at = (x: number, y: number) => coronetXY(x, y);
  shape.moveTo(...at(-6.2, 112));
  shape.quadraticCurveTo(...at(0, 110.4), ...at(6.2, 112));
  shape.lineTo(...at(11.5, 126));
  shape.lineTo(...at(6.6, 119.5));
  shape.lineTo(...at(6.5, 133));
  shape.lineTo(...at(2.7, 120.5));
  shape.lineTo(...at(0, 138));
  shape.lineTo(...at(-2.7, 120.5));
  shape.lineTo(...at(-6.5, 133));
  shape.lineTo(...at(-6.6, 119.5));
  shape.lineTo(...at(-11.5, 126));
  shape.closePath();
  return shape;
}

/** A straight tapered bar from a to b, for the pieces of the seconds hand. */
function bar(ax: number, ay: number, bx: number, by: number, wa: number, wb: number): Shape {
  const len = Math.hypot(bx - ax, by - ay);
  const nx = -(by - ay) / len;
  const ny = (bx - ax) / len;
  const s = new Shape();
  s.moveTo(ax + nx * wa, ay + ny * wa);
  s.lineTo(ax - nx * wa, ay - ny * wa);
  s.lineTo(bx - nx * wb, by - ny * wb);
  s.lineTo(bx + nx * wb, by + ny * wb);
  s.closePath();
  return s;
}

/**
 * The lightning-bolt seconds hand: a thin stem with one sharp step halfway
 * out, ending in an arrowhead that reads the minute track.
 */
function lightningHand(): Shape[] {
  const tip = new Shape();
  tip.moveTo(-0.042, 0.8);
  tip.lineTo(0.042, 0.8);
  tip.lineTo(0, 0.93);
  tip.closePath();
  return [
    bar(0, -0.26, 0, -0.1, 0.017, 0.013), // counterweight
    bar(0, -0.1, 0, 0, 0.009, 0.009),
    bar(0, 0, 0.036, 0.475, 0.008, 0.013),
    bar(0.042, 0.482, -0.042, 0.398, 0.011, 0.011), // the step back
    bar(-0.036, 0.405, 0, 0.81, 0.013, 0.007),
    tip,
  ];
}

export function buildWatch(maxAnisotropy = 8): Watch {
  const group = new Group();
  const geos: BufferGeometry[] = [];
  const mats: Material[] = [];
  const mat = <T extends Material>(m: T): T => (mats.push(m), m);
  const add = (
    parent: Group,
    geo: BufferGeometry,
    material: Material | Material[],
    cast = true,
    receive = true
  ) => {
    geos.push(geo);
    const mesh = new Mesh(geo, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };
  /** A turned part: profile is [radius, height] pairs, bottom to top. */
  const turned = (profile: [number, number][], material: Material, cast = true) => {
    const geo = new LatheGeometry(
      profile.map(([r, z]) => new Vector2(r, z)),
      160
    );
    geo.rotateX(Math.PI / 2); // lathe height (y) becomes depth toward the viewer (z)
    return add(group, creased(geo, 0.5), material, cast);
  };

  /* ── Materials: Oystersteel, white gold, Chromalight, orange lacquer ── */
  const brushed = mat(
    new MeshStandardMaterial({ color: 0xc3c8ce, metalness: 1, roughness: 0.34, side: DoubleSide })
  );
  const polished = mat(
    new MeshStandardMaterial({ color: 0xe9ecef, metalness: 1, roughness: 0.045, side: DoubleSide })
  );
  const handSteel = mat(new MeshStandardMaterial({ color: 0xf4f6f8, metalness: 1, roughness: 0.1 }));
  const lume = mat(
    new MeshStandardMaterial({
      color: 0xf3f7f1,
      roughness: 0.6,
      metalness: 0,
      emissive: 0xcfe9dc,
      emissiveIntensity: 0.14,
    })
  );
  const orange = mat(
    new MeshStandardMaterial({
      color: 0xff5f12,
      roughness: 0.38,
      metalness: 0,
      emissive: 0xff4a00,
      emissiveIntensity: 0.22,
    })
  );

  const dialTexture = new CanvasTexture(drawDial(1536));
  dialTexture.colorSpace = SRGBColorSpace;
  dialTexture.anisotropy = maxAnisotropy;
  const dialMat = mat(
    new MeshStandardMaterial({ map: dialTexture, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.9 })
  );

  /* ── Middle case and lugs: one piece of steel ── */
  // Mirror-polished down the convex flanks, brushed on top of the lugs.
  const flankProfile: [number, number][] = [
    [1.2, Z_BOT],
    [CASE_R - flankInset(0) - 0.03, Z_BOT + 0.006],
  ];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    flankProfile.push([CASE_R - flankInset(u), Z_BOT + 0.03 + (Z_TOP - Z_BOT - 0.04) * u]);
  }
  flankProfile.push([CASE_R - flankInset(1) - 0.008, Z_TOP], [1.06, Z_TOP]);
  turned(flankProfile, polished);
  for (const sx of [1, -1]) for (const sy of [1, -1]) add(group, lugGeometry(sx, sy), [brushed, polished]);

  // Screw-down caseback: deep, because the magnetic shield sits behind it
  turned(
    [
      [0, Z_BACK],
      [0.86, Z_BACK + 0.008],
      [0.97, Z_BACK + 0.06],
      [1.08, Z_BACK + 0.11],
      [1.17, Z_BACK + 0.16],
      [1.21, Z_BOT + 0.01],
    ],
    brushed
  );

  /* ── Bezel: one wide, smooth, domed ring of polished steel ── */
  const bezelProfile: [number, number][] = [
    [1.03, 0.12],
    [1.03, 0.246],
    [1.04, 0.258],
    [1.058, 0.264],
  ];
  for (let i = 1; i <= 14; i++) {
    const p = quad(new Vector2(1.058, 0.264), new Vector2(1.25, 0.262), new Vector2(1.335, 0.085), i / 14);
    bezelProfile.push([p.x, p.y]);
  }
  bezelProfile.push([1.338, Z_TOP]);
  turned(bezelProfile, polished);

  // Rehaut: the steel wall between dial and crystal
  const GLASS_R = 1.004;
  turned(
    [
      [0.985, 0],
      [0.998, 0.05],
      [GLASS_R, 0.15],
      [GLASS_R, Z_CRYSTAL - 0.045],
    ],
    polished,
    false
  );

  /* ── Dial ── */
  const dial = add(group, new CircleGeometry(0.985, 128), dialMat, false, true);
  dial.position.z = 0.001;

  /* ── Applied coronet at twelve ── */
  const coronet = add(
    group,
    new ExtrudeGeometry(createCoronetShape(), {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    }),
    handSteel
  );
  coronet.position.z = 0.002;
  const ballGeo = new SphereGeometry(2.6 * S, 16, 12);
  geos.push(ballGeo);
  for (const [cx, cy] of CORONET) {
    const ball = new Mesh(ballGeo, handSteel);
    const [bx, by] = coronetXY(cx, cy);
    ball.position.set(bx, by, 0.014);
    group.add(ball);
  }

  /* ── Hour markers: broad white-gold batons filled with Chromalight ── */
  for (let i = 1; i < 12; i++) {
    const marker = new Group();
    marker.rotation.z = -i * 30 * RAD;
    const quarter = i % 3 === 0;
    const w = (quarter ? 18 : 15) * S;
    const len = (quarter ? 47 : 44) * S;
    const midY = 156 * S - len / 2;

    const frame = add(
      marker,
      new ExtrudeGeometry(roundedRect(w, len, 1.6 * S), {
        depth: 0.02,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 2,
      }),
      handSteel
    );
    frame.position.set(0, midY, 0.002);

    const fill = add(
      marker,
      new ExtrudeGeometry(roundedRect(w - 5 * S, len - 5 * S, 0.8 * S), { depth: 0.004, bevelEnabled: false }),
      lume,
      false
    );
    fill.position.set(0, midY, 0.0245);
    group.add(marker);
  }

  /* ── Hands: white-gold batons, then the lightning bolt ── */
  const flat = { bevelEnabled: false } as const;
  const baton = (length: number, half: number, z: number) => {
    const hand = new Group();
    const body = new Shape();
    body.moveTo(-half * 0.8, -0.13);
    body.lineTo(half * 0.8, -0.13);
    body.lineTo(half, 0);
    body.lineTo(half, length - 0.045);
    body.lineTo(0, length);
    body.lineTo(-half, length - 0.045);
    body.lineTo(-half, 0);
    body.closePath();
    add(
      hand,
      new ExtrudeGeometry(body, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
      handSteel
    );
    const inlay = new Shape();
    const li = half - 0.014;
    inlay.moveTo(-li, 0.12);
    inlay.lineTo(li, 0.12);
    inlay.lineTo(li, length - 0.06);
    inlay.lineTo(0, length - 0.03);
    inlay.lineTo(-li, length - 0.06);
    inlay.closePath();
    add(hand, new ExtrudeGeometry(inlay, { depth: 0.004, ...flat }), lume, false).position.z = 0.0135;
    const boss = add(hand, new CylinderGeometry(half * 1.9, half * 1.9, 0.012, 32), handSteel);
    boss.rotation.x = Math.PI / 2;
    boss.position.z = 0.006;
    hand.position.z = z;
    group.add(hand);
    return hand;
  };
  const hour = baton(0.56, 0.042, 0.04);
  const minute = baton(0.9, 0.034, 0.064);

  const seconds = new Group();
  for (const piece of lightningHand()) add(seconds, new ExtrudeGeometry(piece, { depth: 0.007, ...flat }), orange);
  const hub = add(seconds, new CylinderGeometry(0.05, 0.05, 0.01, 40), orange);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.005;
  seconds.position.z = 0.09;
  group.add(seconds);

  const pin = add(group, new CylinderGeometry(0.02, 0.02, 0.03, 24), polished);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = 0.1;

  /* ── Crystal: flat green sapphire (Glace Verte) ── */
  // Clear face-on; the tint gathers at the edge, which glows green.
  const crystalMat = mat(
    new MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0,
      metalness: 0,
      transmission: 1,
      thickness: 0.13,
      ior: 1.77,
      attenuationColor: 0x7df0b4,
      attenuationDistance: 1.6,
      envMapIntensity: 0.22,
      specularIntensity: 0.5,
    })
  );
  turned(
    [
      [0, 0.15],
      [GLASS_R, 0.15],
      [GLASS_R, Z_CRYSTAL],
      [0, Z_CRYSTAL],
    ],
    crystalMat,
    false
  ).receiveShadow = false;
  // The chamfered edge, where the green collects and glows
  const edgeMat = mat(
    new MeshStandardMaterial({
      color: 0x0a6b3c,
      emissive: 0x17de7c,
      emissiveIntensity: 1.7,
      roughness: 0.18,
      metalness: 0,
      side: DoubleSide,
    })
  );
  turned(
    [
      [GLASS_R, Z_CRYSTAL - 0.045],
      [GLASS_R, Z_CRYSTAL],
      [1.027, Z_CRYSTAL - 0.02],
      [1.027, 0.15],
    ],
    edgeMat,
    false
  ).receiveShadow = false;

  /* ── Twinlock crown at three: fluted, screwed down, no crown guards ── */
  const crown = new Group();
  const tube = add(crown, new CylinderGeometry(0.13, 0.13, 0.1, 32), polished);
  tube.rotation.z = Math.PI / 2;
  tube.position.x = 0.03;
  const TEETH = 30;
  const fluted = new Shape();
  for (let i = 0; i < TEETH; i++) {
    const a = (i / TEETH) * Math.PI * 2;
    const step = (Math.PI * 2) / TEETH;
    const pts: [number, number][] = [
      [0.203, 0.08],
      [0.203, 0.5],
      [0.188, 0.64],
      [0.188, 0.94],
    ];
    pts.forEach(([r, f], k) => {
      const p = polar(r, a + f * step);
      if (i === 0 && k === 0) fluted.moveTo(p.x, p.y);
      else fluted.lineTo(p.x, p.y);
    });
  }
  fluted.closePath();
  const knobGeo = new ExtrudeGeometry(fluted, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelOffset: -0.012,
    bevelSegments: 2,
  });
  knobGeo.rotateY(Math.PI / 2);
  const knob = add(crown, knobGeo, polished);
  knob.position.x = 0.075;
  const capGeo = new LatheGeometry(
    [
      [0.186, 0],
      [0.17, 0.02],
      [0.12, 0.034],
      [0, 0.04],
    ].map(([r, h]) => new Vector2(r, h)),
    48
  );
  capGeo.rotateZ(-Math.PI / 2); // lathe height (y) runs out along the stem (x)
  const cap = add(crown, capGeo, polished);
  cap.position.x = 0.27;

  const CROWN_X = CASE_R - 0.03;
  crown.position.set(CROWN_X, 0, (Z_TOP + Z_BOT) / 2);
  group.add(crown);

  /* ── Oyster bracelet: polished centre links, brushed outers ── */
  const PITCH = 0.42;
  const THICK = 0.2;
  const CENTRE_W = 0.5;
  const OUTER_W = 0.4;
  const OUTER_X = CENTRE_W / 2 + 0.018 + OUTER_W / 2;
  const SEL_CENTRE_Y = LUG_TIP_Y + 0.005; // where the end link's centre piece stops
  const SEL_OUTER_Y = SEL_CENTRE_Y - PITCH / 2;

  const linkGeo = (width: number) => {
    const geo = new ExtrudeGeometry(roundedRect(THICK, PITCH - 0.014, 0.075), {
      depth: width - 0.03,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelOffset: -0.012,
      bevelSegments: 3,
      curveSegments: 8,
    });
    geo.center();
    geo.rotateY(Math.PI / 2); // runs across the wrist
    geos.push(geo);
    return geo;
  };
  const centreGeo = linkGeo(CENTRE_W);
  const outerGeo = linkGeo(OUTER_W);

  // End link: one solid piece cut to the curve of the case, sloping down with the lugs
  const SEL_SLOPE = (linkTop(SEL_CENTRE_Y) - linkTop(CASE_R)) / (SEL_CENTRE_Y - CASE_R);
  const selTop = (y: number) => linkTop(CASE_R) + SEL_SLOPE * (y - CASE_R);
  const endLink = (x0: number, x1: number, yEnd: number) => {
    const edge = (x: number) => Math.sqrt((CASE_R + 0.012) ** 2 - x * x);
    const pts: Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const x = x0 + ((x1 - x0) * i) / 10;
      pts.push(new Vector2(x, edge(x)));
    }
    for (let y = edge(x1) + 0.05; y < yEnd - 0.02; y += 0.05) pts.push(new Vector2(x1, y));
    pts.push(new Vector2(x1, yEnd), new Vector2(x0, yEnd));
    for (let y = yEnd - 0.05; y > edge(x0) + 0.02; y -= 0.05) pts.push(new Vector2(x0, y));
    const geo = new ExtrudeGeometry(new Shape(pts), {
      depth: THICK - 0.03,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelOffset: -0.012,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -THICK + 0.015);
    return reshape(geo, (_x, y, z) => z + selTop(y));
  };

  // The bracelet's line: it leaves the lugs at their slope, then wraps the wrist
  const along = (s: number) => {
    let y = SEL_OUTER_Y;
    let z = selTop(SEL_OUTER_Y) - THICK / 2;
    const a0 = Math.atan(-SEL_SLOPE);
    const step = 0.01;
    for (let d = 0; d < s; d += step) {
      const a = a0 + 0.5 * d;
      y += Math.cos(a) * step;
      z -= Math.sin(a) * step;
    }
    return { y, z, a: a0 + 0.5 * s };
  };

  for (const turn of [0, Math.PI]) {
    const strap = new Group();
    strap.rotation.z = turn;
    group.add(strap);

    add(strap, endLink(-CENTRE_W / 2, CENTRE_W / 2, SEL_CENTRE_Y), [polished, polished]);
    add(strap, endLink(CENTRE_W / 2 + 0.018, LUG_IN_X - 0.012, SEL_OUTER_Y), [brushed, brushed]);
    add(strap, endLink(-LUG_IN_X + 0.012, -CENTRE_W / 2 - 0.018, SEL_OUTER_Y), [brushed, brushed]);

    for (let i = 0; i < 7; i++) {
      const taper = Math.max(0.82, 1 - i * 0.03);
      const place = (geo: BufferGeometry, material: Material, x: number, s: number) => {
        const { y, z, a } = along(s);
        const m = new Mesh(geo, material);
        m.position.set(x * taper, y, z);
        m.rotation.x = -a;
        m.scale.x = taper;
        m.castShadow = m.receiveShadow = true;
        strap.add(m);
      };
      place(centreGeo, polished, 0, (i + 1) * PITCH);
      place(outerGeo, brushed, OUTER_X, (i + 0.5) * PITCH);
      place(outerGeo, brushed, -OUTER_X, (i + 0.5) * PITCH);
    }
  }

  return {
    group,
    setHands(h, m, s) {
      hour.rotation.z = -h * RAD;
      minute.rotation.z = -m * RAD;
      seconds.rotation.z = -s * RAD;
    },
    setCrown(pull, spinDeg) {
      crown.position.x = CROWN_X + pull * 0.06;
      crown.rotation.x = spinDeg * RAD;
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      dialTexture.dispose();
    },
  };
}
