// Fetches the scanned models and materials the house is built from into
// .house-assets/ (not committed). All are CC0 from polyhaven.com.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

const MODELS = [
  "potted_plant_01", "potted_plant_02", "potted_plant_04", "chess_set", "mid_century_lounge_chair",
  "modern_arm_chair_01", "modern_wooden_cabinet", "desk_lamp_arm_01", "modern_ceiling_lamp_01",
  "throw_pillows_01", "ceramic_vase_01", "side_table_01", "hanging_picture_frame_01", "pot_enamel_01",
  "brass_candleholders",
];
const MATERIALS = [
  "oak_veneer_01", "walnut_veneer", "herringbone_parquet", "laminate_floor_02",
  "wool_boucle", "rough_linen", "velour_velvet", "white_plaster_02",
];
const OUT = ".house-assets";
const HOST = "dl.polyhaven.org";
const headers = { "User-Agent": "asset-fetch/1.0" };
let bytes = 0;

async function save(file, to) {
  const path = normalize(join(OUT, to));
  if (!path.startsWith(OUT + "/")) throw new Error(`refusing path ${to}`);
  if (new URL(file.url).host !== HOST) throw new Error(`refusing host ${file.url}`);
  const ok = (b) => createHash("md5").update(b).digest("hex") === file.md5;
  if (existsSync(path) && ok(readFileSync(path))) return;
  const res = await fetch(file.url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${file.url}`);
  const body = Buffer.from(await res.arrayBuffer());
  if (!ok(body)) throw new Error(`checksum mismatch: ${file.url}`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
  bytes += body.length;
}

for (const id of [...MODELS, ...MATERIALS]) {
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers })).json();
  if (MODELS.includes(id)) {
    const g = files.gltf["2k"].gltf;
    await save(g, `${id}/${id}.gltf`);
    for (const [name, f] of Object.entries(g.include)) await save(f, `${id}/${name}`);
  } else {
    for (const [map, key] of [["diff", "Diffuse"], ["nor", "nor_gl"], ["rough", "Rough"]])
      await save(files[key]["2k"].jpg, `${id}/${map}.jpg`);
  }
  console.log(id);
}
console.log(`${(bytes / 1e6).toFixed(0)} MB fetched`);
