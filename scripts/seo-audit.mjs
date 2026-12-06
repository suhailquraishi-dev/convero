#!/usr/bin/env node
/**
 * URL-level SEO audit of a deployed site. Reads its sitemap, fetches every URL once and writes a CSV.
 * Usage: node scripts/seo-audit.mjs [origin] [out.csv]
 * Defaults: https://convero.online and docs/growth/URL_AUDIT.csv. Read-only; sends nothing anywhere else.
 */
import fs from "node:fs";

const origin = (process.argv[2] ?? "https://convero.online").replace(/\/+$/, "");
const out = process.argv[3] ?? "docs/growth/URL_AUDIT.csv";
const UA = "Mozilla/5.0 (compatible; ConveroSEOAudit/1.0)";

const get = async (url, redirect = "manual") => fetch(url, { redirect, headers: { "user-agent": UA } });
const pick = (html, re) => (html.match(re)?.[1] ?? "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();
const csv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const sitemap = await (await get(`${origin}/sitemap.xml`, "follow")).text();
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const rows = [];
const titles = new Map();
const inbound = new Map(urls.map((u) => [new URL(u).pathname, 0]));

for (const url of urls) {
  const res = await get(url);
  const html = res.status === 200 ? await res.text() : "";
  const path = new URL(url).pathname;
  const title = pick(html, /<title>([^<]*)<\/title>/);
  const desc = pick(html, /<meta name="description" content="([^"]*)"/);
  const canonical = pick(html, /<link rel="canonical" href="([^"]*)"/);
  const robots = pick(html, /<meta name="robots" content="([^"]*)"/);
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  const ogTitle = !!pick(html, /<meta property="og:title" content="([^"]*)"/);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      const j = JSON.parse(m[1]);
      return [].concat(j["@graph"] ?? j).map((x) => x["@type"]).join("+");
    } catch {
      return "INVALID";
    }
  });
  const links = new Set([...html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)].map((m) => m[1].replace(/\/$/, "") || "/"));
  for (const l of links) if (inbound.has(l) && l !== path) inbound.set(l, inbound.get(l) + 1);
  titles.set(title, (titles.get(title) ?? 0) + 1);
  const kind = path === "/" ? "home" : path.startsWith("/tools") ? "category" : path.startsWith("/guides") ? "guide" : /-converter$/.test(path) ? "format hub" : /^\/(compress-image-to|resize-image-to)/.test(path) ? "preset" : ["/about", "/contact", "/privacy", "/terms", "/cookies", "/security", "/acceptable-use", "/help"].includes(path) ? "trust/legal" : path === "/convert" ? "universal converter" : "tool";
  rows.push({ url, kind, status: res.status, canonical, selfCanonical: canonical === url || canonical === `${url}/` || (path === "/" && canonical === origin), indexable: res.status === 200 && !/noindex/.test(robots) ? "yes" : "no", title, titleLen: title.length, desc, descLen: desc.length, h1, og: ogTitle, schema: ld.join(" ") || "none", outLinks: links.size, path });
}

const header = ["URL", "Page type", "Tool status", "HTTP status", "Canonical", "Indexable", "Sitemap", "Title", "Title length", "Meta description length", "H1 count", "Open Graph", "Schema", "Internal links out", "Internal links in (from sitemap pages)", "Issues", "Priority"];
const lines = [header.map(csv).join(",")];
for (const r of rows) {
  const issues = [];
  if (r.status !== 200) issues.push(`HTTP ${r.status}`);
  if (!r.selfCanonical) issues.push("canonical not self");
  if (r.indexable !== "yes") issues.push("not indexable");
  if (r.h1 !== 1) issues.push(`${r.h1} H1`);
  if (!r.title) issues.push("no title");
  if (titles.get(r.title) > 1) issues.push("duplicate title");
  if (r.titleLen > 65) issues.push("long title (may truncate)");
  if (!r.desc) issues.push("no description");
  if (r.descLen > 170) issues.push("long description (may truncate)");
  if (r.schema.includes("INVALID")) issues.push("invalid JSON-LD");
  const inb = inbound.get(r.path) ?? 0;
  if (inb === 0) issues.push("no inbound links from other sitemap pages");
  const priority = issues.some((i) => /HTTP|canonical|indexable|invalid|no title|duplicate/.test(i)) ? "High" : issues.length ? "Low" : "None";
  lines.push([r.url, r.kind, r.kind === "tool" || r.kind === "preset" ? "available" : "n/a", r.status, r.canonical, r.indexable, "yes", r.title, r.titleLen, r.descLen, r.h1, r.og ? "yes" : "no", r.schema, r.outLinks, inb, issues.join("; ") || "none", priority].map(csv).join(","));
}
fs.writeFileSync(out, lines.join("\n") + "\n");
console.log(`${rows.length} URLs audited from ${origin}; written to ${out}`);
