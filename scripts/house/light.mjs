// The baked light, from 16-bit to a lossless WebP. Eight bits are few for dim
// walls, so values are stored as a cube root (components/home/baked.ts undoes
// it) and dithered; lossy compression would turn the gradients into blocks.
import { readFileSync, statSync } from "node:fs";
import sharp from "sharp";

const size = Number(process.argv[2]);
const BAKED = 5; // CEIL in bake.py, which wrote square roots
const CEIL = 2; // LIGHT_CEIL in components/home/baked.ts
let s = 1;
const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;

for (const zone of ["down", "up"]) {
  const b = readFileSync(`.house-assets/${zone}-light.raw`);
  const px = new Uint16Array(b.buffer, b.byteOffset, b.length / 2);
  const smooth = await sharp(px, { raw: { width: size, height: size, channels: 3 } })
    .median(5).blur(1.6).toColourspace("rgb16").raw({ depth: "ushort" }).toBuffer();
  for (const [w, tag] of [[2048, ""], [1024, "-small"]]) {
    const { data, info } = await sharp(new Uint16Array(smooth.buffer, smooth.byteOffset, smooth.length / 2), { raw: { width: size, height: size, channels: 3 } })
      .resize(w, w, { kernel: "cubic" }).toColourspace("rgb16").raw({ depth: "ushort" }).toBuffer({ resolveWithObject: true });
    const from = new Uint16Array(data.buffer, data.byteOffset, data.length / 2);
    if (from.length !== w * w * 3) throw new Error(`expected 16-bit RGB, got ${JSON.stringify(info)}`);
    const out = Buffer.alloc(from.length);
    for (let i = 0; i < from.length; i += 3) {
      const d = rand() - 0.5; // one throw per texel, so the dither has no colour
      for (let k = 0; k < 3; k++) {
        const v = from[i + k] / 65535;
        out[i + k] = Math.max(0, Math.min(255, Math.round(Math.cbrt(Math.min(1, (v * v * BAKED) / CEIL)) * 255 + d)));
      }
    }
    const file = `public/house/${zone}-light${tag}.webp`;
    await sharp(out, { raw: { width: w, height: w, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(file);
    console.log(file, (statSync(file).size / 1e6).toFixed(2), "MB");
  }
}
