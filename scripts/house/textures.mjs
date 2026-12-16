// Turns the fetched scans into the small texture sets the house uses, for both
// Blender (which reads .house-assets/tex) and the site (public/house/tex).
import { mkdirSync, readdirSync } from "node:fs";
import { basename } from "node:path";
import sharp from "sharp";

const A = ".house-assets";
const OUT = [`${A}/tex`, "public/house/tex"];
OUT.forEach((d) => mkdirSync(d, { recursive: true }));

const write = async (img, name, size) => {
  const png = await img.resize(size, size, { fit: "fill" }).png().toBuffer();
  await sharp(png).jpeg({ quality: 95 }).toFile(`${OUT[0]}/${name}.jpg`);
  await sharp(png).webp({ quality: /nor$/.test(name) ? 82 : 78 }).toFile(`${OUT[1]}/${name}.webp`);
};

const SETS = {
  plaster: ["white_plaster_02", 512], herringbone: ["herringbone_parquet", 2048], walnut: ["walnut_veneer", 1024],
  oak: ["oak_veneer_01", 1024], boucle: ["wool_boucle", 1024], linen: ["rough_linen", 1024], velvet: ["velour_velvet", 1024],
};
for (const [name, [id, size]] of Object.entries(SETS)) {
  let diff = sharp(`${A}/${id}/diff.jpg`);
  // dyed cloths become undyed, so the house can tint them
  if (name === "linen" || name === "velvet") {
    const grey = await diff.greyscale().toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
    const mean = grey.data.reduce((a, b) => a + b, 0) / grey.data.length;
    const k = 215 / mean;
    const out = Buffer.from(grey.data.map((v) => Math.max(0, Math.min(255, 215 + (v * k - 215) * 0.8))));
    diff = sharp(out, { raw: { width: grey.info.width, height: grey.info.height, channels: 1 } });
  }
  if (!["plaster", "boucle"].includes(name)) await write(diff, `${name}-diff`, size);
  await write(sharp(`${A}/${id}/nor.jpg`), `${name}-nor`, size);
  await write(sharp(`${A}/${id}/rough.jpg`), `${name}-rough`, Math.min(1024, size));
}

// The scanned models' own maps, small: each is one object in a room.
const MODELS = {
  potted_plant_01: 1024, potted_plant_02: 1024, potted_plant_04: 512, chess_set: 1024, mid_century_lounge_chair: 1024,
  modern_arm_chair_01: 1024, modern_wooden_cabinet: 1024, desk_lamp_arm_01: 1024, ceramic_vase_01: 512,
  side_table_01: 1024, pot_enamel_01: 1024, brass_candleholders: 512, hanging_picture_frame_01: 512,
};
for (const [id, size] of Object.entries(MODELS))
  for (const f of readdirSync(`${A}/${id}/textures`)) {
    if (/flame|candles_|holders_0[13]|artwork/.test(f)) continue;
    const name = basename(f).replace(/_2k\.(jpg|png)$/, "").replace("_nor_gl", "-nor").replace(/_(diff|arm|rough|alpha)$/, "-$1");
    await write(sharp(`${A}/${id}/textures/${f}`), name, size);
  }
console.log(readdirSync(OUT[1]).join(" "));
