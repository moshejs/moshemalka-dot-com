import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  ImageBitmapLoader,
  Texture,
  Vector2,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { INNER_FROM, INNER_TO, type Daylight } from "@/lib/daylight";
import { FLOOR2, type Floor } from "@/lib/house";
import shared from "@/scripts/house/materials.json";
import bedroom from "@/scripts/house/materials/bedroom.json";
import den from "@/scripts/house/materials/den.json";
import entrykitchen from "@/scripts/house/materials/entrykitchen.json";
import living from "@/scripts/house/materials/living.json";

/**
 * Loads a floor of the house built by scripts/house: geometry, and the light
 * Blender worked out for it, in two layers: the lamps, and the daylight. The
 * shader mixes them by the hour (lib/daylight.ts). Nothing here casts a shadow;
 * it only adds what depends on where you stand (reflections, the lamps' shine)
 * and lets the weave and grain catch the light.
 */
type Group_ = {
  mat: string;
  /** What it belongs to, if that moves; see lib/opens.ts. */
  part?: string;
  kind: "lm" | "vc";
  verts: number;
  count: number;
  wide: boolean;
  uv: [number, number, number, number];
  pos: number;
  nor: number;
  uv0: number;
  /** Lamps by vertex, or the map's coordinates; both maps share them. */
  light: number;
  /** Daylight by vertex; "vc" only. */
  sky?: number;
  idx: number;
};
type Head = { origin: [number, number, number]; extent: number; ceil: number; skyCeil: number; groups: Group_[] };
type Recipe = {
  set?: string;
  color: string;
  map?: boolean;
  diff?: string;
  nor?: number;
  rough?: number;
  metal?: number;
  emit?: number[];
  power?: number;
  double?: boolean;
  repeat?: number[];
  glass?: boolean;
  opacity?: number;
};

/** The shared surfaces and each area's own; scripts/house/kit.py reads the same files. */
export const RECIPES: Record<string, Recipe> = { ...shared, ...entrykitchen, ...living, ...den, ...bedroom };

/** Brightest light the maps hold, stored as a cube root; see scripts/house/light.mjs. */
const LIGHT_CEIL = 2;

/** How much of the daylight drawn curtains keep out. */
export const BEHIND = 0.84;

/** How much daylight there is where the window can't be seen. */
const FILL = 0.3;

const LAMPS = 5;
export type Lamp = { at: [number, number, number]; color: string; power: number };

/** Where daylight comes in: the balcony door, and upstairs the den's window too. */
const WINDOWS: Record<Floor, [Vector3, Vector3]> = {
  down: [new Vector3(-1.2, 1.2, -3.1), new Vector3(0, -50, 0)],
  up: [new Vector3(-1.2, FLOOR2 + 1.2, -3.1), new Vector3(1.55, FLOOR2 + 1.45, 7.75)],
};
/** How strong the lamps are where this is drawn: some rooms keep them on by day. */
const HOUSE_Z = {
  vertex: "varying float vHouseZ;",
  place: "vHouseZ = (modelMatrix * vec4(transformed, 1.0)).z;",
  fragment: `varying float vHouseZ; uniform float lampLevel; uniform float innerLevel;
        float lampsHere() { return mix(lampLevel, innerLevel, smoothstep(${INNER_FROM.toFixed(1)}, ${INNER_TO.toFixed(1)}, vHouseZ)); }`,
};
/** Lampshades: brightest where you look straight into them. */
const SHADE = /shade|globe|lamp_01_glass/;

/** Scanned models keep their own maps: name → which maps exist. */
export const SCANS: Record<string, "arm" | "rough"> = {
  potted_plant_04: "arm",
  chess_set_board: "arm",
  chess_set_pieces_black: "arm",
  chess_set_pieces_white: "arm",
  ceramic_vase_01: "arm",
  pot_enamel_01: "arm",
  brass_candleholders_02: "arm",
};
/** The few parts of them that don't. */
export const PLAIN: Record<string, Recipe> = {
  brass_candleholders_candles: { color: "#efe3cc", rough: 0.6 },
  brass_candleholders_flame: { color: "#ffd9a0", emit: [1, 0.7, 0.36], power: 5 },
  modern_ceiling_globe: { color: "#fff", emit: [1, 0.78, 0.5], power: 2.6 },
  modern_ceiling_lamp_01_glass: { color: "#f7ead6", emit: [1, 0.78, 0.5], power: 1.6 },
  modern_ceiling_lamp_01: { color: "#8b857c", rough: 0.35, metal: 1 },
};

async function unpack(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${res.status} ${url}`);
  return new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

export class Baker {
  private loader = new ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  private unsent: Texture[] = [];
  private textures = new Map<string, Promise<Texture>>();
  private all: Texture[] = [];
  /** Everything that gives light of its own, and what a room's daylight makes of it unlit. */
  private emitters: { colour: Color; unlit: Color }[] = [];
  /** Shared by every surface, so the hour changes in one place and builds no shaders. */
  private light = { lampLevel: { value: 1 }, innerLevel: { value: 1 }, skyColor: { value: new Color(0, 0, 0) } };
  /** How far the living-room curtains are drawn, 0 to 1. Only that floor's daylight goes. */
  private drawn: Record<Floor, { drawn: { value: number } }> = { down: { drawn: { value: 0 } }, up: { drawn: { value: 0 } } };

  constructor(private anisotropy: number, private small: boolean) {}

  draw(curtains: number) {
    this.drawn.down.drawn.value = curtains;
  }

  /** The hour: how strong the lamps are, and what the sky is like. */
  setLight({ lampLevel, innerLevel, skyColor }: Daylight) {
    this.light.lampLevel.value = lampLevel;
    this.light.skyColor.value.setRGB(...skyColor);
    this.light.innerLevel.value = innerLevel;
    // the shader adds each lamp's own light, by the room it is in
    for (const e of this.emitters) e.colour.copy(e.unlit).multiply(this.light.skyColor.value);
  }

  /** A texture by name, shared, on the GPU once. `repeat` gets its own copy. */
  private tex(name: string, colour: boolean, repeat?: number[]) {
    const key = `${name}|${repeat ?? ""}`;
    let p = this.textures.get(key);
    if (!p) {
      p = this.loader.loadAsync(name.startsWith("/") ? name : `/house/tex/${name}.webp`).then((image) => {
        const t = new Texture(image);
        t.flipY = false; // already turned over while decoding, off the main thread
        t.needsUpdate = true;
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = this.anisotropy;
        if (colour) t.colorSpace = SRGBColorSpace;
        if (repeat) t.repeat.set(repeat[0], repeat[1]);
        this.all.push(t);
        this.unsent.push(t);
        return t;
      });
      this.textures.set(key, p);
    }
    return p;
  }

  private async material(name: string, kind: "lm" | "vc", floor: Lit) {
    const scan = SCANS[name];
    // lib/baked.test.ts sees to it that every surface has a recipe; one that slipped
    // through is drawn in clay, which beats no house at all
    const r = RECIPES[name] ?? PLAIN[name] ?? { color: "#8a7f74" };
    if (r?.emit) {
      const [x, y, z] = r.emit;
      const glow = new Color(x, y, z).multiplyScalar(r.power ?? 1);
      const own = (colour: Color, unlit: number) =>
        this.emitters.push({ colour, unlit: new Color(r.color).multiplyScalar(unlit) });
      const wire = (s: WebGLProgramParametersWithUniforms) => {
        Object.assign(s.uniforms, this.light, { lampGlow: { value: glow } });
        s.vertexShader = s.vertexShader
          .replace("#include <common>", `#include <common>\n${HOUSE_Z.vertex}`)
          .replace("#include <begin_vertex>", `#include <begin_vertex>\n${HOUSE_Z.place}`);
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform vec3 lampGlow; ${HOUSE_Z.fragment}`);
      };
      if (!SHADE.test(name)) {
        const lamp = new MeshBasicMaterial({ color: glow.clone(), side: DoubleSide });
        lamp.onBeforeCompile = (s) => {
          wire(s);
          s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "diffuseColor.rgb += lampGlow * lampsHere();");
        };
        lamp.customProgramCacheKey = () => "lamp";
        own(lamp.color, 0.14);
        return lamp;
      }
      const shade = new MeshStandardMaterial({ color: "#000", roughness: 1, envMapIntensity: 0, emissive: glow.clone(), side: DoubleSide });
      shade.onBeforeCompile = (s) => {
        wire(s);
        s.fragmentShader = s.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          "totalEmissiveRadiance = (totalEmissiveRadiance + lampGlow * lampsHere()) * mix(0.22, 1.0, pow(saturate(dot(normal, normalize(vViewPosition))), 0.9));",
        );
      };
      shade.customProgramCacheKey = () => "shade";
      own(shade.emissive, 0.155);
      return shade;
    }
    const m = new MeshStandardMaterial({ name, dithering: true });
    if (scan) {
      const [diff, nor, arm] = await Promise.all([
        this.tex(`${name}-diff`, true),
        this.tex(`${name}-nor`, false),
        this.tex(`${name}-${scan}`, false),
      ]);
      m.map = diff;
      m.normalMap = nor;
      m.roughnessMap = arm;
      m.metalness = 0;
      if (scan === "arm") {
        m.metalnessMap = arm;
        m.metalness = 1;
      }
      if (/plant/.test(name)) m.side = DoubleSide;
    } else {
      const diff = r.diff ?? (r.map ? `${r.set}-diff` : null);
      const [map, nor, rough] = await Promise.all([
        diff ? this.tex(diff, true) : null,
        r.set ? this.tex(`${r.set}-nor`, false, r.repeat) : null,
        r.set ? this.tex(`${r.set}-rough`, false, r.repeat) : null,
      ]);
      m.map = map;
      m.normalMap = nor;
      m.roughnessMap = rough;
      m.normalScale = new Vector2(r.nor ?? 1, r.nor ?? 1);
      m.color.set(r.color);
      m.roughness = r.rough ?? 0.8;
      m.metalness = r.metal ?? 0;
      if (r.double) m.side = DoubleSide;
    }
    if (r?.glass) {
      m.transparent = true;
      m.depthWrite = false;
      m.opacity = r.opacity ?? 0.16;
    }
    light_(m, kind, floor, this.light, !!r?.glass);
    return m;
  }

  async floor(which: Floor, lamps: Lamp[]): Promise<Group> {
    const size = this.small ? "-small" : "";
    const [buf, map, sky] = await Promise.all([
      unpack(`/house/${which}.bin`),
      this.tex(`/house/${which}-light${size}.webp`, false),
      this.tex(`/house/${which}-sky${size}.webp`, false),
    ]);
    const n = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
    const base = 4 + n;
    const lit: Lit = { map, sky, ceil: head.ceil, skyCeil: head.skyCeil, lamps, windows: WINDOWS[which], drawn: this.drawn[which] };
    const floor = new Group();
    await Promise.all(
      head.groups.map(async (g) => {
        const geo = new BufferGeometry();
        geo.setAttribute("position", new BufferAttribute(new Uint16Array(buf, base + g.pos, g.verts * 4), 4, true));
        geo.setAttribute("normal", new BufferAttribute(new Int8Array(buf, base + g.nor, g.verts * 4), 4, true));
        const uv = new Uint16Array(buf, base + g.uv0, g.verts * 2);
        const out = new Float32Array(uv.length);
        for (let i = 0; i < uv.length; i++) out[i] = g.uv[i % 2] + (uv[i] / 65535) * g.uv[2 + (i % 2)];
        geo.setAttribute("uv", new BufferAttribute(out, 2));
        if (g.kind === "lm") geo.setAttribute("bakedUv", new BufferAttribute(new Uint16Array(buf, base + g.light, g.verts * 2), 2, true));
        else geo.setAttribute("baked", new BufferAttribute(new Uint8Array(buf, base + g.light, g.verts * 4), 4, true));
        if (g.kind === "vc") geo.setAttribute("bakedSky", new BufferAttribute(new Uint8Array(buf, base + g.sky!, g.verts * 4), 4, true));
        geo.setIndex(new BufferAttribute(g.wide ? new Uint32Array(buf, base + g.idx, g.count) : new Uint16Array(buf, base + g.idx, g.count), 1));
        const mesh = new Mesh(geo, await this.material(g.mat, g.kind, lit));
        mesh.name = g.mat;
        if (g.part) mesh.userData.part = g.part;
        // glass goes on after everything behind it
        if (RECIPES[g.mat]?.glass) mesh.renderOrder = 2;
        mesh.scale.setScalar(head.extent);
        mesh.position.set(...head.origin);
        floor.add(mesh);
      }),
    );
    return floor;
  }

  /** Textures loaded since the last call, for sending to the GPU one at a time. */
  fresh() {
    return this.unsent.splice(0);
  }

  dispose() {
    for (const t of this.all) t.dispose();
  }
}

type Lit = { map: Texture; sky: Texture; ceil: number; skyCeil: number; lamps: Lamp[]; windows: [Vector3, Vector3]; drawn: { drawn: { value: number } } };

/** Swap three's lighting for the baked light, plus shine from the lamps. */
function light_(m: MeshStandardMaterial, kind: "lm" | "vc", { map, sky, ceil, skyCeil, lamps, windows, drawn }: Lit, hour: object, glass: boolean) {
  const at = Array.from({ length: LAMPS }, (_, i) => new Vector3(...(lamps[i]?.at ?? [0, -50, 0])));
  const power = Array.from({ length: LAMPS }, (_, i) => new Color(lamps[i]?.color ?? "#000").multiplyScalar(lamps[i]?.power ?? 0));
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, hour, drawn, {
      bakedMap: { value: map },
      bakedSkyMap: { value: sky },
      bakedCeil: { value: new Vector2(ceil, skyCeil) },
      lampAt: { value: at },
      lampPower: { value: power },
      windowAt: { value: windows },
    });
    const lm = kind === "lm";
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${HOUSE_Z.vertex}\n${lm ? "attribute vec2 bakedUv; varying vec2 vBaked;" : "attribute vec4 baked; attribute vec4 bakedSky; varying vec3 vBaked; varying vec3 vBakedSky;"}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${HOUSE_Z.place}\n${lm ? "vBaked = bakedUv;" : "vBaked = baked.rgb; vBakedSky = bakedSky.rgb;"}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${lm ? "uniform sampler2D bakedMap; uniform sampler2D bakedSkyMap; varying vec2 vBaked;" : "varying vec3 vBaked; varying vec3 vBakedSky;"}
        uniform vec2 bakedCeil; uniform vec3 lampAt[${LAMPS}]; uniform vec3 lampPower[${LAMPS}]; uniform vec3 windowAt[2];
        uniform vec3 skyColor; uniform float drawn; ${HOUSE_Z.fragment}
        float most(vec3 v) { return max(v.r, max(v.g, v.b)); }
        // which way a small light lies, and how much of it arrives
        vec4 from_(vec3 at) {
          vec3 d = (viewMatrix * vec4(at, 1.0)).xyz + vViewPosition;
          float r2 = max(dot(d, d), 0.04);
          return vec4(d / sqrt(r2), 1.0 / r2);
        }`,
      )
      .replace(
        "#include <lights_fragment_maps>",
        `float lampsOn = lampsHere();
        // indoors, what gets past the curtains
        vec3 skyHere = skyColor * (1.0 - ${BEHIND.toFixed(2)} * drawn * step(-3.215, vHouseZ));
        float lampShare = lampsOn / max(lampsOn + most(skyHere) / 2.3, 1e-4);
        vec3 lampFell = ${lm ? "texture2D(bakedMap, vBaked).rgb" : "vBaked"};
        vec3 skyFell = ${lm ? "texture2D(bakedSkyMap, vBaked).rgb" : "vBakedSky"};
        ${
          lm
            ? `lampFell *= lampFell * lampFell * ${LIGHT_CEIL.toFixed(1)}; skyFell *= skyFell * skyFell * ${LIGHT_CEIL.toFixed(1)};`
            : "lampFell *= lampFell * bakedCeil.x; skyFell *= skyFell * bakedCeil.y;"
        }
        // How open a place is, from either layer at full strength, so that a
        // corner stays a corner whatever the hour.
        // Bare metal takes no diffuse light, so none was baked for it.
        float lampSeen = mix(smoothstep(0.0, 0.5, most(lampFell)), 1.0, metalnessFactor);
        float skySeen = max(lampSeen * 0.6, mix(smoothstep(0.0, 0.3, most(skyFell)), 1.0, metalnessFactor));
        float seen = mix(skySeen, lampSeen, lampShare);
        vec3 toward = vec3(0.0); float total = 1e-4;
        for (int i = 0; i < ${LAMPS}; i++) {
          vec4 l = from_(lampAt[i]);
          vec3 p = lampPower[i] * l.w;
          float w = max(p.r, p.g);
          toward += l.xyz * w; total += w;
          float facing = saturate(dot(geometryNormal, l.xyz)) * step(0.0, dot(nonPerturbedNormal, l.xyz));
          reflectedLight.directSpecular += p * lampsOn * facing * lampSeen * min(BRDF_GGX(l.xyz, geometryViewDir, geometryNormal, material), vec3(6.0));
        }
        toward /= total;
        vec4 w0 = from_(windowAt[0]); vec4 w1 = from_(windowAt[1]);
        vec3 out_ = (w0.xyz * w0.w + w1.xyz * w1.w) / (w0.w + w1.w);
        vec3 bend = geometryNormal - nonPerturbedNormal;
        lampFell *= clamp(1.0 + 1.15 * dot(bend, toward), 0.35, 1.8);
        skyFell *= clamp(1.0 + 1.15 * dot(bend, out_), 0.35, 1.8);
        // Daylight goes on round corners further than the bake follows it, and
        // eyes get used to a dim room. Where the lamps reach is a fair map of
        // how open each place is, without their colour.
        float open_ = dot(lampFell, vec3(0.3, 0.5, 0.2));
        skyFell += ${FILL.toFixed(2)} * open_ / (0.45 + open_);
        irradiance += (lampFell * lampsOn + skyFell * skyHere) * PI${glass ? " * 0.4" : ""};
        #ifdef USE_ENVMAP
          radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * mix(seen, 1.0, ${glass ? "1.0" : "0.1"}) * mix(0.65, 1.0, metalnessFactor);
        #endif`,
      );
    if (glass)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        "diffuseColor.a = mix(opacity, 0.7, pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 4.0));\n#include <opaque_fragment>",
      );
  };
  m.customProgramCacheKey = () => `baked-${kind}${glass ? "-glass" : ""}`;
}
