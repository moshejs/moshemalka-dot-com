#!/usr/bin/env node
// Tells IndexNow (Bing, Yandex, Seznam, Naver and others) which pages changed.
// Run by .github/workflows/indexnow.yml after each successful production
// deploy; `--dry-run` prints what would be sent.
//
// Each host's live sitemap is read, and only URLs whose <lastmod> is today or
// yesterday (UTC) are submitted, so a deploy that changed no page sends
// nothing. The key is public by design: it is served at /<key>.txt on both
// hosts, which is how IndexNow checks that the sender owns the site.
const KEY = "1ccb367bd60ce55bc82e3ec323c7bec4";
const HOSTS = ["moshemalka.com", "name.moshemalka.com"];
const ENDPOINT = "https://api.indexnow.org/indexnow";
const dryRun = process.argv.includes("--dry-run");

const day = (offset) => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10);
const recent = new Set([day(0), day(1)]);
let failed = false;

for (const host of HOSTS) {
  const keyLocation = `https://${host}/${KEY}.txt`;
  const [sitemap, keyFile] = await Promise.all([
    fetch(`https://${host}/sitemap.xml`),
    fetch(keyLocation),
  ]);
  if (!sitemap.ok) {
    console.error(`${host}: sitemap.xml returned ${sitemap.status}`);
    failed = true;
    continue;
  }
  if (!keyFile.ok || (await keyFile.text()).trim() !== KEY) {
    console.error(`${host}: key file is not live at ${keyLocation}`);
    failed = true;
    continue;
  }
  const xml = await sitemap.text();
  const urlList = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .map((m) => ({
      loc: m[1].match(/<loc>([^<]+)<\/loc>/)?.[1],
      lastmod: m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.slice(0, 10),
    }))
    .filter((u) => u.loc && new URL(u.loc).host === host && recent.has(u.lastmod))
    .map((u) => u.loc);

  if (!urlList.length) {
    console.log(`${host}: no page changed in the last two days, nothing to send`);
    continue;
  }
  if (dryRun) {
    console.log(`${host}: would send ${urlList.join(", ")}`);
    continue;
  }
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation, urlList }),
  });
  // 200: accepted. 202: accepted, key check pending.
  if (res.status === 200 || res.status === 202) {
    console.log(`${host}: sent ${urlList.length} URL${urlList.length > 1 ? "s" : ""} (HTTP ${res.status})`);
  } else {
    console.error(`${host}: IndexNow returned ${res.status} ${await res.text()}`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
