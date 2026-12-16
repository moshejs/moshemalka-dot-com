// The camera positions from lib/house.ts, as JSON for Blender.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const js = stripTypeScriptTypes(readFileSync("lib/house.ts", "utf8"));
const { VIEWS } = await import("data:text/javascript," + encodeURIComponent(js));
console.log(JSON.stringify(VIEWS));
