import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { gunzipSync } from "zlib";
import { PLAIN, RECIPES, SCANS } from "@/components/home/baked";
import { PICTURES } from "@/components/home/pictures";
import { PHASES } from "./daylight";
import { VIEWS, type ViewId } from "./house";
import { stillUrl } from "./still";

const root = join(__dirname, "..", "public");
type Head = { skyCeil?: number; groups: { mat: string; kind: string; sky?: number }[] };
const heads = (["down", "up"] as const).map((floor): [string, Head] => {
  const b = gunzipSync(readFileSync(join(root, "house", `${floor}.bin`)));
  return [floor, JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString())];
});
const missing = (files: string[]) => files.filter((f) => !existsSync(join(root, f)));

describe("the baked house", () => {
  it.each(heads)("has a recipe, and its textures, for everything %s", (_, { groups }) => {
    const names = [...new Set(groups.map((g) => g.mat))];
    expect(names.filter((n) => !(n in RECIPES || n in PLAIN || n in SCANS))).toEqual([]);
    const maps = names.flatMap((n) => {
      if (SCANS[n]) return ["diff", "nor", SCANS[n]].map((k) => `${n}-${k}`);
      const r = { ...PLAIN, ...RECIPES }[n];
      return [r.diff ?? (r.map ? `${r.set}-diff` : ""), ...(r.set ? [`${r.set}-nor`, `${r.set}-rough`] : [])].filter(Boolean);
    });
    expect(missing(maps.map((m) => `house/tex/${m}.webp`))).toEqual([]);
  });

  it.each(heads)("carries daylight as well as lamplight %s", (floor, { skyCeil, groups }) => {
    expect(skyCeil).toBeGreaterThan(0);
    expect(groups.filter((g) => g.kind === "vc" && g.sky === undefined)).toEqual([]);
    expect(missing([`house/${floor}-light.webp`, `house/${floor}-light-small.webp`, `house/${floor}-sky.webp`, `house/${floor}-sky-small.webp`])).toEqual([]);
  });

  it("keeps no scan that nothing uses", () => {
    const used = new Set(heads.flatMap(([, h]) => h.groups.map((g) => g.mat)));
    expect(Object.keys(SCANS).filter((n) => !used.has(n))).toEqual([]);
  });

  it("has a still for every view at every hour, and every picture on the walls", () => {
    const views = Object.keys(VIEWS) as ViewId[];
    expect(missing(views.flatMap((v) => PHASES.flatMap((p) => [stillUrl(v, p), stillUrl(v, p, true)])))).toEqual([]);
    expect(missing(PICTURES.map((p) => p.url))).toEqual([]);
    expect(missing(["gamatria", "hebrabic"].map((s) => `house/wall/screen-${s}.webp`))).toEqual([]);
    expect(missing(["city", "city-day", "city-night"].map((c) => `house/${c}.webp`))).toEqual([]);
  });
});
