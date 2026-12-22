import { MathUtils, type MeshBasicMaterial } from "three";
import type { SpotifyState } from "@/lib/stats";
import { canvas, texture } from "./textures";

const W = 1280;
const H = 720;

/**
 * The TV. With Spotify connected it shows what is playing; otherwise it is
 * the sunrise alarm clock the owner turned his real one into. It has two
 * pictures, and dissolves from the one showing to the other.
 */
export type Tv = ReturnType<typeof makeTv>;
const DISSOLVE = 1.6; // seconds

export function makeTv(sans: string, still = false, now: () => Date = () => new Date()) {
  const faces = [canvas(W, H), canvas(W, H)];
  const maps = faces.map(({ c }) => texture(c));
  /** Which picture is up, and how much of the second one shows. */
  let up = 0;
  const share = { value: 0 };
  let at = 0;
  let { ctx } = faces[0];
  let song: SpotifyState | null = null;
  let art: HTMLImageElement | null = null;

  const clip = (text: string, max: number) => {
    if (ctx.measureText(text).width <= max) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
    return `${t}…`;
  };

  function clock() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2a2f63");
    g.addColorStop(0.45, "#a6577a");
    g.addColorStop(0.75, "#f59a5b");
    g.addColorStop(1, "#ffd98c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const sun = ctx.createRadialGradient(W / 2, H * 0.96, 30, W / 2, H * 0.96, 420);
    sun.addColorStop(0, "rgba(255,246,205,1)");
    sun.addColorStop(0.34, "rgba(255,222,140,0.95)");
    sun.addColorStop(1, "rgba(255,180,100,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);
    if (still) return; // the poster can't keep time, so it shows none
    ctx.fillStyle = "#fffaf0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 220px ${sans}`;
    const time = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "America/New_York",
    })
      .format(now())
      .replace(/\s?[AP]M/i, "");
    ctx.fillText(time, W / 2, H * 0.42);
  }

  function playing(s: SpotifyState) {
    ctx.fillStyle = "#16110e";
    ctx.fillRect(0, 0, W, H);
    if (art) {
      ctx.save();
      ctx.filter = "blur(60px) saturate(1.3)";
      ctx.globalAlpha = 0.75;
      ctx.drawImage(art, -120, -400, W + 240, W + 240);
      ctx.restore();
      ctx.fillStyle = "rgba(12,8,6,0.42)";
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(art, 90, 130, 460, 460);
    }
    const x = art ? 610 : 110;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.direction = "ltr";
    ctx.fillStyle = "rgba(255,246,232,0.8)";
    ctx.font = `500 38px ${sans}`;
    ctx.fillText(s.kind === "playing" ? "Playing" : "Last played", x, 262);
    ctx.fillStyle = "#fffaf2";
    ctx.font = `650 78px ${sans}`;
    ctx.fillText(clip(s.track, W - x - 80), x, 362);
    ctx.fillStyle = "rgba(255,246,232,0.88)";
    ctx.font = `500 48px ${sans}`;
    ctx.fillText(clip(s.artist, W - x - 80), x, 436);
  }

  /** Draw what is on again: the clock's minute has changed. */
  function draw() {
    ctx = faces[up].ctx;
    if (song) playing(song);
    else clock();
    maps[up].needsUpdate = true;
  }
  draw();

  return {
    maps,
    draw,
    /** Teach a screen's material to show both pictures. */
    wire(m: MeshBasicMaterial) {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { tvOther: { value: maps[1] }, tvShare: share });
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform sampler2D tvOther; uniform float tvShare;")
          .replace("#include <map_fragment>", // one goes before the other comes, so their words never lie across each other
            "diffuseColor *= texture2D(map, vMapUv) * (1.0 - smoothstep(0.0, 0.6, tvShare)) + texture2D(tvOther, vMapUv) * smoothstep(0.4, 1.0, tvShare);");
      };
      m.customProgramCacheKey = () => "tv";
    },
    /** Get a track ready behind what is on; `step` then dissolves to it. */
    async show(s: SpotifyState) {
      let cover: HTMLImageElement | null = null;
      if (s.albumArt) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = s.albumArt;
        cover = await img.decode().then(
          () => img,
          () => null,
        );
      }
      song = s;
      art = cover;
      up = 1 - up;
      draw();
    },
    /** Move the dissolve on; true while it is going. */
    step(dt: number, instant: boolean) {
      if (at === up) return false;
      at = instant ? up : MathUtils.clamp(at + (Math.sign(up - at) * dt) / DISSOLVE, 0, 1);
      share.value = at;
      return true;
    },
    dispose: () => maps.forEach((m) => m.dispose()),
  };
}
