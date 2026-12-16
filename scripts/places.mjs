// Web copies of the owner's travel photographs: one per place for /places, and
// the ones framed on the walls of the house. All come from Wall Atlas plates
// screened as clear (no people, logos or protected works). Re-encoding drops
// every bit of metadata, location included.
// Usage: node scripts/places.mjs <folder of Wall Atlas concepts>
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const from = process.argv[2];
if (!from) throw new Error("usage: node scripts/places.mjs <concepts folder>");
const dirs = readdirSync(from);
const file = (plate) => {
  const [id, panel] = plate.split(".");
  return `${from}/${dirs.find((d) => d.startsWith(`${id}-`))}/preview/${id}_${panel}.jpg`;
};

// `at` picks the part a frame shows when its shape differs from the photo's.
const PLACES = [
  ["Marrakesh", "065.1", 2025, "A tiled gate", "A wall fountain in Marrakesh: an arch of blue, green and ochre zellige tile inside a carved frame."],
  ["Madrid", "032.1", 2025, "The Segovia viaduct at sundown", "The concrete arch of Madrid’s Segovia viaduct, with an orange sunset and trees under it."],
  ["Barcelona", "035.1", 2025, "Casa Batlló", "The front of Casa Batlló in Barcelona: mask-shaped balconies, bone-like window frames and a wall of broken blue tile."],
  ["Paris", "013.1", 2024, "The Eiffel Tower, early", "The Eiffel Tower in silhouette, the sun low beside it and small clouds across a blue sky."],
  ["London", "005.1", 2024, "The Thames at blue hour", "Lit brick buildings along the Thames in London after sunset, seen across dark blue water."],
  ["Milan", "020.1", 2025, "Milano Centrale", "A half-round window high in Milan’s central station, under a deep carved stone arch, in black and white."],
  ["Lake Como", "172.2", 2025, "Off Varenna", "A sailboat at anchor on Lake Como, with blue mountains on both sides."],
  ["São Paulo", "067.1", 2025, "The Oca, Ibirapuera Park", "The Oca in São Paulo: a low white concrete dome with three round windows, in black and white."],
  ["Cancún", "051.1", 2025, "The lagoon at sunset", "The sun going down over the lagoon in Cancún, with dark trees in front."],
  ["Punta Cana", "155.4", 2017, "From the water", "Turquoise water off Punta Cana, a line of palms on the shore and a storm cloud behind."],
  ["Antigua", "056.2", 2025, "Shirley Heights", "A green inlet in Antigua seen through a stone arch of the old fort at Shirley Heights."],
  ["Barbados", "049.1", 2025, "The mouth of a cave", "Looking out of a cave in Barbados onto rippled sand, grass and a bright blue sea."],
  ["Key West", "078.2", 2026, "Sundown from Mallory Square", "A huge yellow sun touching the sea at Key West under an orange sky."],
  ["Miami", "077.3", 2023, "Biscayne Bay", "Sunset clouds in orange and grey over Biscayne Bay, with Miami’s towers small on the horizon."],
];
const WALLS = [
  ["couch", "049.1", 1280, 800, "centre"],
  ["cabinet", "065.1", 500, 680, "centre"],
  ["bedroom", "062.1", 960, 600, "south"],
  ["den-1", "032.1", 1024, 640, "centre"],
  ["den-2", "172.2", 1024, 640, "centre"],
  ["den-3", "077.3", 1024, 640, "centre"],
  ["den-4", "035.1", 1024, 640, "centre"],
  ["den-5", "051.1", 1024, 640, "centre"],
  ["den-6", "067.1", 1024, 640, "south"],
];

mkdirSync("public/places", { recursive: true });
mkdirSync("public/house/wall", { recursive: true });
const out = [];
for (const [place, plate, year, what, alt] of PLACES) {
  const slug = place.normalize("NFD").replace(/[^a-zA-Z ]/g, "").toLowerCase().replaceAll(" ", "-");
  const shot = async (px, size, quality) => {
    const put = (q) => sharp(file(plate)).resize(...px, { fit: "inside", withoutEnlargement: true }).webp({ quality: q }).toFile(`public/places/${slug}${size}.webp`);
    const first = await put(quality);
    return first.size > px[0] * 180 ? put(quality - 22) : first; // tile and stone are all detail
  };
  const big = await shot([1400, 1400], "", 78);
  const small = await shot([640, 800], "-640", 74);
  console.log(slug, `${big.width}x${big.height}`, (big.size / 1024) | 0, "KB;", `${small.width}x${small.height}`, (small.size / 1024) | 0, "KB");
  out.push({ place, slug, year, what, alt, w: big.width, h: big.height, small: small.width });
}
writeFileSync("data/places.json", JSON.stringify(out, null, 2) + "\n");
for (const [name, plate, w, h, position] of WALLS) {
  const { size } = await sharp(file(plate)).resize(w, h, { fit: "cover", position }).webp({ quality: 80 }).toFile(`public/house/wall/${name}.webp`);
  console.log("wall", name, (size / 1024) | 0, "KB");
}
