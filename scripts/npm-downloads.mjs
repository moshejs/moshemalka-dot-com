// Writes data/npm-downloads.json: last-month download counts from npm's public
// API for every package in OSS_PACKAGES (lib/portfolio.ts). /projects shows
// these numbers with the period they cover.
//
// Run by hand when the numbers should move; the build never calls the network:
//   node scripts/npm-downloads.mjs
//
// Scoped packages can't be fetched in bulk; there are none today.
import { readFileSync, writeFileSync } from "node:fs";

const portfolio = readFileSync(new URL("../lib/portfolio.ts", import.meta.url), "utf8");
const list = portfolio.slice(portfolio.indexOf("export const OSS_PACKAGES"));
const names = [...list.matchAll(/\{ name: "([^"]+)"/g)].map((m) => m[1]);
if (names.length === 0) throw new Error("npm-downloads: found no packages in lib/portfolio.ts");

const res = await fetch(`https://api.npmjs.org/downloads/point/last-month/${names.join(",")}`);
if (!res.ok) throw new Error(`npm-downloads: npm answered ${res.status}`);
const body = await res.json();

const packages = {};
let start = "";
let end = "";
for (const name of names) {
  const row = body[name];
  if (!row || typeof row.downloads !== "number") throw new Error(`npm-downloads: no count for ${name}`);
  packages[name] = row.downloads;
  start ||= row.start;
  end ||= row.end;
}

writeFileSync(
  new URL("../data/npm-downloads.json", import.meta.url),
  `${JSON.stringify({ start, end, packages }, null, 2)}\n`,
);
const total = Object.values(packages).reduce((a, b) => a + b, 0);
console.log(`npm-downloads: ${names.length} packages, ${total} downloads, ${start} to ${end}`);
