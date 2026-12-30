import {
  Color,
  DataTexture,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { PHASES, type Daylight, type Phase } from "@/lib/daylight";
import { FLOOR2 } from "@/lib/house";

/**
 * The skyline by day, at dusk and at night, all from one place and the same to
 * the pixel (scripts/house/city.py), so they fade into each other. Dawn is the
 * day's, coloured by the shader, with the last windows still lit.
 */
type Shot = Exclude<Phase, "dawn">;
const SHOTS: readonly Shot[] = ["day", "dusk", "night"];
const IMAGES: Record<Shot, string> = {
  day: "/house/city-day.webp",
  dusk: "/house/city.webp",
  night: "/house/city-night.webp",
};
const needs = (light: Daylight): Shot[] => SHOTS.filter((p) => light.city[p] > 0 || (light.city.dawn > 0 && p !== "dusk"));

/** How high a storey of the nearest buildings is in the pictures. */
const STOREY = 0.0465;
/** From the balcony: how wide the picture is, and where its middle lies. */
const OUTSIDE = [2.8, 0, -0.06] as const;

/** Where the horizon runs in the pictures, up from the bottom. */
const HORIZON = 0.245;

/**
 * The view out of the windows. It is far away, so what you see of it depends
 * only on which way you look: the picture is laid out by direction, not on a
 * wall outside. Walking about leaves it still, the way a city is, and both
 * floors look out on the same one.
 */
export class City {
  private maps = Object.fromEntries(SHOTS.map((p) => [p, { value: new DataTexture(new Uint8Array([36, 26, 53, 255]), 1, 1) as Texture }])) as Record<Shot, { value: Texture }>;
  private shares = { value: new Vector4(0, 0, 1, 0) };
  private light: Daylight | null = null;
  /** Pre-dawn to sunrise. */
  private rise = { value: 0 };
  private got = new Set<Shot>();
  private asked = new Map<Shot, Promise<void>>();
  private made: MeshBasicMaterial[] = [];

  constructor(private changed: () => void) {
    for (const p of SHOTS) {
      this.maps[p].value.colorSpace = SRGBColorSpace;
      this.maps[p].value.needsUpdate = true;
    }
  }

  /** Which pictures the hour calls for; resolves when they are here. */
  setLight(light: Daylight) {
    this.light = light;
    this.share();
    return Promise.all(needs(light).map((p) => this.fetch(p)));
  }

  private share() {
    const { light, got } = this;
    if (!light) return;
    // until a picture arrives the others stand in for it
    const here = (p: Phase) => !got.size || (p === "dawn" ? got.has("day") : got.has(p));
    const have = PHASES.map((p) => (here(p) ? light.city[p] : 0));
    this.rise.value = MathUtils.smoothstep(light.altitude, -8, 2);
    const sum = have.reduce((a, b) => a + b, 0);
    if (sum) this.shares.value.fromArray(have.map((v) => v / sum));
    this.changed();
  }

  private fetch(p: Shot) {
    let wait = this.asked.get(p);
    if (!wait) {
      wait = new TextureLoader().loadAsync(IMAGES[p]).then(
        (t) => {
          t.colorSpace = SRGBColorSpace;
          t.anisotropy = 8;
          // past the edges the city goes on, turned about
          t.wrapS = t.wrapT = MirroredRepeatWrapping;
          this.maps[p].value.dispose();
          this.maps[p].value = t;
          this.got.add(p);
          this.share();
        },
        () => {},
      );
      this.asked.set(p, wait);
    }
    return wait;
  }

  /**
   * A surface to see it through. `spread` is how wide the picture is, as a
   * tangent, and `centre` which way its middle and its horizon lie, for someone
   * downstairs and someone upstairs; on the stairs it is in between.
   */
  view(w: number, h: number, down: { spread: number; centre: [number, number] }, up: typeof down, level: number, behind = false) {
    const m = new MeshBasicMaterial({ color: new Color().setScalar(level), side: DoubleSide });
    const uniforms = {
      cityDown: { value: new Vector4(down.spread, ...down.centre, 0) },
      cityUp: { value: new Vector4(up.spread, ...up.centre, 0) },
      cityWay: { value: new Vector2(behind ? -1 : 1, HORIZON) },
      cityOut: { value: new Vector3(...OUTSIDE) },
      cityShares: this.shares,
      cityRise: this.rise,
      cityDay: this.maps.day,
      cityDusk: this.maps.dusk,
      cityNight: this.maps.night,
    };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vFar;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvFar = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vFar;
          uniform vec4 cityDown; uniform vec4 cityUp; uniform vec2 cityWay; uniform vec4 cityShares;
          uniform vec3 cityOut; uniform float cityRise; uniform sampler2D cityDay; uniform sampler2D cityDusk; uniform sampler2D cityNight;`,
        )
        .replace(
          "#include <map_fragment>",
          `vec4 look = mix(cityDown, cityUp, smoothstep(1.7, ${(FLOOR2 + 1.45).toFixed(2)}, cameraPosition.y));
          // out on the balcony there is more of it to see
          float out_ = cameraPosition.y < ${FLOOR2.toFixed(2)} ? smoothstep(-2.6, -3.7, cameraPosition.z) : 0.0;
          look = mix(look, vec4(cityOut, 0.0), out_);
          vec2 way = vec2(vFar.x * cityWay.x, vFar.y) / max(abs(vFar.z), 0.3) - look.yz;
          vec2 cityUv = vec2(0.5 + way.x / look.x, cityWay.y + way.y * 1.5 / look.x);
          // below the picture its lowest storey goes on down, into the dark of the street
          float under = smoothstep(0.03, -0.22, cityUv.y) * out_;
          vec2 cityX = dFdx(cityUv);
          vec2 cityY = dFdy(cityUv);
          if (out_ > 0.0 && cityUv.y < 0.0) cityUv.y = mod(cityUv.y, ${STOREY});
          vec3 day = textureGrad(cityDay, cityUv, cityX, cityY).rgb;
          // the film look takes colour out of anything this bright: put it in first
          day = max(mix(vec3(dot(day, vec3(0.3, 0.5, 0.2))), day, 1.7), 0.0);
          vec3 night = textureGrad(cityNight, cityUv, cityX, cityY).rgb;
          float high = smoothstep(0.02, 0.4, abs(cityUv.y) - ${HORIZON.toFixed(3)});
          vec3 early = mix(vec3(0.2, 0.22, 0.4), vec3(0.08, 0.1, 0.24), high);
          vec3 sunrise = mix(vec3(2.9, 1.15, 0.62), vec3(0.85, 0.72, 1.15), high);
          vec3 dawn = day * mix(early, sunrise, cityRise) + night * (1.0 - cityRise) * 0.8;
          diffuseColor.rgb *= dawn * cityShares.x + day * 1.9 * cityShares.y + textureGrad(cityDusk, cityUv, cityX, cityY).rgb * cityShares.z + night * cityShares.w;
          diffuseColor.rgb *= 1.0 - 0.75 * under;`,
        );
    };
    m.customProgramCacheKey = () => "city";
    this.made.push(m);
    return new Mesh(new PlaneGeometry(w, h), m);
  }

  /** The pictures in hand, to be sent to the GPU ahead of time. */
  textures() {
    return SHOTS.map((p) => this.maps[p].value);
  }

  dispose() {
    for (const p of SHOTS) this.maps[p].value.dispose();
    for (const m of this.made) m.dispose();
  }
}
