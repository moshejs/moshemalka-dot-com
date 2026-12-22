// The baked light, from 16-bit to a lossless WebP. Eight bits are few for dim
// walls, so values are stored as a cube root (components/home/baked.ts undoes
// it) and dithered; lossy compression would turn the gradients into blocks.
//   node scripts/house/light.mjs <raw dir> <out dir> <lamps px> <sky px>
import { readFileSync, statSync } from "node:fs";
import sharp from "sharp";

const [rawDir, outDir, ...px] = process.argv.slice(2);
// bake.py eased the light to fit under 2 (its CEIL, and LIGHT_CEIL in
// components/home/baked.ts) and wrote it here as a square root

/** `sizes` are the files wanted; a rough bake is smaller than that and stays so. */
const LAYERS = [
  { name: "light", size: Number(px[0]), sizes: [2048, 1024] },
  { name: "sky", size: Number(px[1]), sizes: [1024, 512] },
];

async function write(zone, { name, size, sizes }) {
  let s = 1;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const words = (b) => new Uint16Array(b.buffer, b.byteOffset, b.length / 2);
  const raw = { raw: { width: size, height: size, channels: 3 } };
  const fine = size >= 4096;
  const smooth = await sharp(words(readFileSync(`${rawDir}/${zone}-${name}.raw`)), raw)
    .median(fine ? 5 : 3).blur(fine ? 1.6 : 0.8).toColourspace("rgb16").raw({ depth: "ushort" }).toBuffer();
  for (const [i, want] of sizes.entries()) {
    const w = Math.min(want, size >> i);
    const { data, info } = await sharp(words(smooth), raw)
      .resize(w, w, { kernel: "cubic" }).toColourspace("rgb16").raw({ depth: "ushort" }).toBuffer({ resolveWithObject: true });
    const from = words(data);
    if (from.length !== w * w * 3) throw new Error(`expected 16-bit RGB, got ${JSON.stringify(info)}`);
    const out = Buffer.alloc(from.length);
    for (let i = 0; i < from.length; i += 3) {
      const d = rand() - 0.5; // one throw per texel, so the dither has no colour
      for (let k = 0; k < 3; k++) {
        const v = from[i + k] / 65535;
        out[i + k] = Math.max(0, Math.min(255, Math.round(Math.cbrt(v * v) * 255 + d)));
      }
    }
    const file = `${outDir}/${zone}-${name}${i ? "-small" : ""}.webp`;
    await sharp(out, { raw: { width: w, height: w, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(file);
    console.log(file, w, (statSync(file).size / 1e6).toFixed(2), "MB");
  }
}

await Promise.all(["down", "up"].flatMap((zone) => LAYERS.map((l) => write(zone, l))));
