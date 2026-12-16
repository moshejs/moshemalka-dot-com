import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

/* Surfaces drawn into canvases once. Seeded, so every visit sees one room. */

export function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

export function texture(c: HTMLCanvasElement, repeat?: [number, number], color = true) {
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  t.anisotropy = 8;
  return t;
}

/** A screen of code: shapes of lines, nothing legible. */
export function drawCode(seed: number) {
  const { c, ctx } = canvas(960, 540);
  const r = rng(seed);
  ctx.fillStyle = "#17141a";
  ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = "#211c24";
  ctx.fillRect(0, 0, 190, 540);
  for (let i = 0; i < 15; i++) {
    ctx.fillStyle = "rgba(255,236,214,0.28)";
    ctx.fillRect(22 + (i % 4 ? 14 : 0), 34 + i * 32, 60 + r() * 70, 8);
  }
  const inks = ["#f0b876", "#8fc7b2", "#e7ddd0", "#d98a74", "#a9b7e0"];
  let depth = 0;
  for (let y = 34; y < 520; y += 23) {
    depth = Math.max(0, Math.min(5, depth + Math.floor(r() * 3) - 1));
    if (r() < 0.12) continue;
    let x = 226 + depth * 30;
    const words = 1 + Math.floor(r() * 5);
    for (let i = 0; i < words; i++) {
      const w = 26 + r() * 92;
      ctx.fillStyle = inks[Math.floor(r() * inks.length)];
      ctx.fillRect(x, y, w, 9);
      x += w + 12;
    }
  }
  return c;
}

/** A soft dark pool, laid under furniture where it meets the floor. */
/** Light falling away from a lamp. */
export function drawGlow() {
  const { c, ctx } = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,214,150,0.9)");
  g.addColorStop(0.25, "rgba(255,190,120,0.34)");
  g.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return c;
}
