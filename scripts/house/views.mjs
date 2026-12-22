// The camera positions from lib/house.ts, as JSON for Blender: each view as a
// desk sees it, and as `<view>-tall` for a phone.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const js = stripTypeScriptTypes(readFileSync("lib/house.ts", "utf8"));
const { VIEWS, poseOf } = await import("data:text/javascript," + encodeURIComponent(js));
console.log(
  JSON.stringify(Object.fromEntries(Object.keys(VIEWS).flatMap((v) => [[v, poseOf(v, "wide")], [`${v}-tall`, poseOf(v, "tall")]]))),
);
