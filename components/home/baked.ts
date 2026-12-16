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
import recipes from "@/scripts/house/materials.json";

/**
 * Loads a floor of the house built by scripts/house: geometry, and the light
 * Blender worked out for it. The light is final, so nothing here casts a
 * shadow; the shader only adds what depends on where you stand (reflections,
 * the lamps' shine) and lets the weave and grain catch the light.
 */
export type Floor = "down" | "up";

type Group_ = {
  mat: string;
  kind: "lm" | "vc";
  verts: number;
  count: number;
  wide: boolean;
  uv: [number, number, number, number];
  pos: number;
  nor: number;
  uv0: number;
  light: number;
  idx: number;
};
type Head = { origin: [number, number, number]; extent: number; ceil: number; groups: Group_[] };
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
};

/** Brightest light the maps hold, stored as a cube root; see scripts/house/light.mjs. */
const LIGHT_CEIL = 2;

const LAMPS = 4;
export type Lamp = { at: [number, number, number]; color: string; power: number };

/** Scanned models keep their own maps: name → which maps exist. */
const SCANS: Record<string, "arm" | "rough"> = {
  potted_plant_01_leaves: "rough",
  potted_plant_01_pot: "rough",
  potted_plant_02_leaves: "rough",
  potted_plant_02_pot: "rough",
  potted_plant_04: "arm",
  chess_set_board: "arm",
  chess_set_pieces_black: "arm",
  chess_set_pieces_white: "arm",
  mid_century_lounge_chair: "arm",
  modern_arm_chair_01_legs: "arm",
  modern_arm_chair_01_pillow: "arm",
  modern_wooden_cabinet: "arm",
  ceramic_vase_01: "arm",
  side_table_01: "arm",
  pot_enamel_01: "arm",
  brass_candleholders_02: "arm",
};
/** The few parts of them that don't. */
const PLAIN: Record<string, Recipe> = {
  brass_candleholders_candles: { color: "#efe3cc", rough: 0.6 },
  brass_candleholders_flame: { color: "#ffd9a0", emit: [1, 0.7, 0.36], power: 5 },
  modern_ceiling_globe: { color: "#fff", emit: [1, 0.78, 0.5], power: 2.6 },
  modern_ceiling_lamp_01_glass: { color: "#fff", emit: [1, 0.78, 0.5], power: 1.6 },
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

  constructor(private anisotropy: number, private small: boolean) {}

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

  private async material(name: string, kind: "lm" | "vc", light: Texture, ceil: number, lamps: Lamp[]) {
    const scan = SCANS[name];
    const r = (recipes as Record<string, Recipe>)[name] ?? PLAIN[name];
    if (!scan && !r) throw new Error(`no material for ${name}`);
    if (r?.emit) {
      const [x, y, z] = r.emit;
      const glow = new Color(x, y, z).multiplyScalar(r.power ?? 1);
      if (name !== "shade" && name !== "modern_ceiling_globe") return new MeshBasicMaterial({ color: glow, side: DoubleSide });
      // a lit shade is brightest where you look straight into it
      const shade = new MeshStandardMaterial({ color: "#000", roughness: 1, envMapIntensity: 0, emissive: glow, side: DoubleSide });
      shade.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          "totalEmissiveRadiance *= mix(0.22, 1.0, pow(saturate(dot(normal, normalize(vViewPosition))), 0.9));",
        );
      };
      shade.customProgramCacheKey = () => "shade";
      return shade;
    }
    const m = new MeshStandardMaterial({ dithering: true });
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
      if (/leaves|plant_04/.test(name)) m.side = DoubleSide;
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
    light_(m, kind, light, ceil, lamps);
    return m;
  }

  async floor(which: Floor, lamps: Lamp[]): Promise<Group> {
    const size = this.small ? "-small" : "";
    const [buf, light] = await Promise.all([unpack(`/house/${which}.bin`), this.tex(`/house/${which}-light${size}.webp`, false)]);
    const n = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
    const base = 4 + n;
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
        geo.setIndex(new BufferAttribute(g.wide ? new Uint32Array(buf, base + g.idx, g.count) : new Uint16Array(buf, base + g.idx, g.count), 1));
        const mesh = new Mesh(geo, await this.material(g.mat, g.kind, light, head.ceil, lamps));
        mesh.name = g.mat;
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

/** Swap three's lighting for the baked light, plus shine from the lamps. */
function light_(m: MeshStandardMaterial, kind: "lm" | "vc", map: Texture, ceil: number, lamps: Lamp[]) {
  const at = Array.from({ length: LAMPS }, (_, i) => new Vector3(...(lamps[i]?.at ?? [0, -50, 0])));
  const power = Array.from({ length: LAMPS }, (_, i) => new Color(lamps[i]?.color ?? "#000").multiplyScalar(lamps[i]?.power ?? 0));
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, { bakedMap: { value: map }, bakedCeil: { value: ceil }, lampAt: { value: at }, lampPower: { value: power } });
    const lm = kind === "lm";
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${lm ? "attribute vec2 bakedUv; varying vec2 vBaked;" : "attribute vec4 baked; varying vec3 vBaked;"}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvBaked = ${lm ? "bakedUv" : "baked.rgb"};`);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${lm ? "uniform sampler2D bakedMap; varying vec2 vBaked;" : "varying vec3 vBaked;"}
        uniform float bakedCeil; uniform vec3 lampAt[${LAMPS}]; uniform vec3 lampPower[${LAMPS}];`,
      )
      .replace(
        "#include <lights_fragment_maps>",
        `vec3 fell = ${lm ? "texture2D(bakedMap, vBaked).rgb" : "vBaked"};
        ${lm ? `fell *= fell * fell * ${LIGHT_CEIL.toFixed(1)};` : "fell *= fell * bakedCeil;"}
        float seen = smoothstep(0.0, 0.5, max(fell.r, max(fell.g, fell.b)));
        // bare metal takes no diffuse light, so none was baked for it
        seen = mix(seen, 1.0, metalnessFactor);
        vec3 toward = vec3(0.0); float total = 1e-4;
        for (int i = 0; i < ${LAMPS}; i++) {
          vec3 d = (viewMatrix * vec4(lampAt[i], 1.0)).xyz + vViewPosition;
          float r2 = max(dot(d, d), 0.04);
          vec3 l = d / sqrt(r2);
          vec3 p = lampPower[i] / r2;
          float w = max(p.r, p.g);
          toward += l * w; total += w;
          float facing = saturate(dot(geometryNormal, l)) * step(0.0, dot(nonPerturbedNormal, l));
          reflectedLight.directSpecular += p * facing * seen * min(BRDF_GGX(l, geometryViewDir, geometryNormal, material), vec3(6.0));
        }
        toward /= total;
        float relief = clamp(1.0 + 1.15 * (dot(geometryNormal, toward) - dot(nonPerturbedNormal, toward)), 0.35, 1.8);
        irradiance += fell * PI * relief;
        #ifdef USE_ENVMAP
          radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * mix(seen, 1.0, 0.1) * mix(0.65, 1.0, metalnessFactor);
        #endif`,
      );
  };
  m.customProgramCacheKey = () => `baked-${kind}`;
}
