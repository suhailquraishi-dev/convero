#!/usr/bin/env node
/**
 * IndexNow submissions for Bing, Yandex, Seznam, Naver and other participating engines (not Google).
 * Submits only URLs that are new to the sitemap, or that you name, and never the same URL twice in a day.
 * Every submission is logged in docs/growth/indexnow-log.json (commit the log after a run).
 *
 *   node scripts/indexnow.mjs                 dry run: list sitemap URLs never submitted
 *   node scripts/indexnow.mjs --submit        submit those URLs
 *   node scripts/indexnow.mjs --submit /guides/jpg-vs-png /merge-pdf   submit named, changed pages
 *
 * Run only against production, after the deployment that added or changed the pages is live.
 * The key is public by design: search engines fetch it from the site to verify ownership.
 */
import fs from "node:fs";

const KEY = "b588bcf9d86337222eca19cfaa06e0d3";
const ORIGIN = "https://convero.online";
const LOG = "docs/growth/indexnow-log.json";
const ENDPOINT = "https://api.indexnow.org/indexnow";

const args = process.argv.slice(2);
const submit = args.includes("--submit");
const named = args.filter((a) => a.startsWith("/")).map((p) => ORIGIN + p);
const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, "utf8")) : { submissions: [] };
const submitted = new Map(log.submissions.flatMap((s) => s.urls.map((u) => [u, s.at])));
const today = new Date().toISOString().slice(0, 10);

const keyFile = await fetch(`${ORIGIN}/${KEY}.txt`);
if (!keyFile.ok || (await keyFile.text()).trim() !== KEY) {
  console.error(`Key file ${ORIGIN}/${KEY}.txt is not live yet. Deploy first.`);
  process.exit(1);
}

let urls;
if (named.length) urls = named;
else {
  const xml = await (await fetch(`${ORIGIN}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !submitted.has(u));
}
urls = urls.filter((u) => (submitted.get(u) ?? "").slice(0, 10) !== today);

if (!urls.length) {
  console.log("Nothing new to submit.");
  process.exit(0);
}
console.log(`${urls.length} URL(s):\n${urls.join("\n")}`);
if (!submit) {
  console.log("\nDry run. Add --submit to send them.");
  process.exit(0);
}

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(ORIGIN).host, key: KEY, keyLocation: `${ORIGIN}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow answered HTTP ${res.status}`);
log.submissions.push({ at: new Date().toISOString(), status: res.status, urls });
fs.writeFileSync(LOG, JSON.stringify(log, null, 2) + "\n");
if (res.status >= 300) process.exit(1);
