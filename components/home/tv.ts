import type { SpotifyState } from "@/lib/stats";
import { canvas, texture } from "./textures";

const W = 1280;
const H = 720;

/**
 * The TV. With Spotify connected it shows what is playing; otherwise it is
 * the sunrise alarm clock the owner turned his real one into.
 */
export function makeTv(sans: string, still = false) {
  const { c, ctx } = canvas(W, H);
  const map = texture(c);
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
      .format(new Date())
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

  function draw() {
    if (song) playing(song);
    else clock();
    map.needsUpdate = true;
  }
  draw();

  return {
    map,
    draw,
    /** Show a track; resolves once its cover is on screen, or without one. */
    async show(s: SpotifyState | null) {
      song = s;
      art = null;
      if (s?.albumArt) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = s.albumArt;
        art = await img.decode().then(
          () => img,
          () => null,
        );
      }
      if (song === s) draw();
    },
  };
}
