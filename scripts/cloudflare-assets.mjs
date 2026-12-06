/**
 * Turns the static export (out/) into two Cloudflare Workers with static assets:
 *
 *   dist/cloudflare/site  convero.online      every page except the converter
 *   dist/cloudflare/app   app.convero.online  the converter (/embed) and the files it loads
 *
 * When the build has no separate converter origin (NEXT_PUBLIC_APP_ORIGIN unset, as for previews)
 * only "site" is written and it serves the converter itself, under the converter's policy.
 *
 * Headers and redirects come from .cloudflare/rules.json, which next.config.ts writes from
 * src/lib/http-rules.ts: the same rules Vercel uses. Run after `STATIC_EXPORT=1 next build`.
 * Usage: node scripts/cloudflare-assets.mjs
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = "out";
const DIST = "dist/cloudflare";
const rules = JSON.parse(readFileSync(".cloudflare/rules.json", "utf8"));
const split = !!rules.appHost;
const COMPAT_DATE = "2026-12-01";

if (!existsSync(OUT)) throw new Error("out/ is missing: run STATIC_EXPORT=1 next build first");
rmSync(DIST, { recursive: true, force: true });

const isEmbed = (name) => name === "embed" || name.startsWith("embed.") || name.startsWith("__next.embed");

/** _headers: one block per path pattern. A header named "! Name" removes one set by an earlier block. */
function headersFile(blocks) {
  const line = (h) => (h.key.startsWith("! ") ? `  ${h.key}` : `  ${h.key}: ${h.value}`);
  return blocks.map(([pattern, hs]) => [pattern, ...hs.map(line)].join("\n")).join("\n\n") + "\n";
}
const immutable = ["/_next/static/*", [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]];
const version = ["/api/version", [...rules.versionHeaders, { key: "Content-Type", value: "application/json" }]];
const embedBlock = (pattern) => [pattern, [{ key: "! Content-Security-Policy" }, ...rules.embedHeaders.filter((h) => !rules.siteHeaders.some((s) => s.key === h.key && s.value === h.value))]];

function writeWorker(dir, name, role, headers) {
  copyFileSync("cloudflare/worker.mjs", path.join(dir, "worker.mjs"));
  const config = {
    $schema: "../../../node_modules/wrangler/config-schema.json",
    name,
    main: "worker.mjs",
    compatibility_date: COMPAT_DATE,
    // No routes or custom domains here: a deploy never changes DNS. Domains are attached in the
    // Cloudflare dashboard only when the owner approves the switch (docs/launch/CLOUDFLARE_MIGRATION.md).
    workers_dev: true,
    assets: { directory: "./public", binding: "ASSETS", html_handling: "drop-trailing-slash" },
    observability: { enabled: false },
    vars: { ROLE: role, SITE_ORIGIN: rules.siteOrigin, APP_ORIGIN: split ? rules.appOrigin : "", HEADERS: JSON.stringify(headers) },
  };
  writeFileSync(path.join(dir, "wrangler.json"), JSON.stringify(config, null, 2) + "\n");
}

// ---------------- site ----------------
const siteDir = path.join(DIST, "site");
const sitePublic = path.join(siteDir, "public");
mkdirSync(sitePublic, { recursive: true });
for (const name of readdirSync(OUT)) {
  if (split && isEmbed(name)) continue;
  cpSync(path.join(OUT, name), path.join(sitePublic, name), { recursive: true });
}
const siteHeaders = [["/*", rules.siteHeaders], immutable, version];
if (!split) {
  // One origin: the converter pages get the converter's policy instead of the site's.
  siteHeaders.push(embedBlock("/embed"), embedBlock("/embed/*"));
}
writeFileSync(path.join(sitePublic, "_headers"), headersFile(siteHeaders));
// The site never serves the converter beside its ads: with no /embed files on the site, those
// addresses reach the Worker, which sends them to the converter's host (worker.mjs).
const siteRedirects = rules.redirects.map((r) => `${r.source} ${r.destination} ${r.permanent ? 308 : 307}`);
writeFileSync(path.join(sitePublic, "_redirects"), siteRedirects.join("\n") + "\n");
writeWorker(siteDir, "convero-site", "site", rules.siteHeaders);

// ---------------- app (converter) ----------------
if (split) {
  const appDir = path.join(DIST, "app");
  const appPublic = path.join(appDir, "public");
  mkdirSync(appPublic, { recursive: true });
  for (const name of readdirSync(OUT)) {
    if (isEmbed(name) || ["_next", "samples", "icon.svg", "apple-icon.png", "pdf.worker.min.mjs", "404.html"].includes(name)) {
      cpSync(path.join(OUT, name), path.join(appPublic, name), { recursive: true });
    }
  }
  writeFileSync(path.join(appPublic, "_headers"), headersFile([["/*", rules.embedHeaders], immutable]));
  // The converter's host serves the converter only: other addresses, its home page included, reach
  // the Worker, which sends them to the site (worker.mjs).
  writeWorker(appDir, "convero-app", "app", rules.embedHeaders);
}

const count = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length;
console.log(`site: ${count(sitePublic)} files${split ? `, app: ${count(path.join(DIST, "app", "public"))} files` : " (converter on the same origin)"}`);
