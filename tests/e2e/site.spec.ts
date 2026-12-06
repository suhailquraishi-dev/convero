/**
 * Site-wide checks against the production build: sitemap, metadata, canonicals, redirects, status
 * codes, broken links, crawlability through plain HTML links, layout widths and accessibility.
 * HTTP-only checks run once (Chromium project); layout and accessibility run in every browser.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { PRESETS } from "../../src/lib/landing";
import { AVAILABLE_TOOLS } from "../../src/lib/registry";
import { ALIAS_REDIRECTS } from "../../src/lib/routes";
import { converterReady, guard } from "./helpers";

async function sitemapPaths(request: import("@playwright/test").APIRequestContext) {
  const xml = await (await request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
}

const attr = (html: string, re: RegExp) => html.match(re)?.[1] ?? null;
const links = (html: string) =>
  [...html.matchAll(/<a[^>]+href="([^"#?]*)[^"]*"/g)].map((m) => m[1]).filter((h) => h.startsWith("/") && !h.startsWith("//"));

test.describe("http", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "HTTP checks run once");

  test("robots.txt and sitemap", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toMatch(/Sitemap: .*\/sitemap\.xml/);
    const paths = await sitemapPaths(request);
    expect(paths.length).toBeGreaterThan(80);
    expect(new Set(paths).size).toBe(paths.length);
    // The converter frame and the owner's /internal page are never listed; every address is lowercase.
    expect(paths.filter((p) => /^\/(embed|internal)(\/|$)/.test(p) || p !== p.toLowerCase())).toEqual([]);
  });

  test("crawler policy, llms.txt, IndexNow key and guide dates", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    for (const bot of ["Googlebot", "Bingbot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "GPTBot"]) expect(robots).toContain(`User-Agent: ${bot}`);
    expect(robots).not.toMatch(/Disallow: \/\s*$/m);
    const llms = await request.get("/llms.txt");
    expect(llms.status()).toBe(200);
    expect(llms.headers()["content-type"]).toContain("text/plain");
    expect(await llms.text()).toMatch(/^# Convero/);
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toMatch(/<loc>[^<]+\/guides\/jpg-vs-png<\/loc>\s*<lastmod>2026-12-06/);
    // Only guides carry a date; other pages must not claim to change on every build.
    expect(xml).not.toMatch(/<loc>[^<]+\/jpg-to-png<\/loc>\s*<lastmod>/);
    const key = fs.readdirSync(path.join(__dirname, "../../public")).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))!;
    expect((await (await request.get(`/${key}`)).text()).trim()).toBe(key.replace(".txt", ""));
  });

  test("every sitemap page: 200, one H1, unique title, description, self canonical, Open Graph, valid JSON-LD", async ({ request }) => {
    const titles = new Map<string, string>();
    for (const path of await sitemapPaths(request)) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      const title = attr(html, /<title>([^<]+)<\/title>/);
      expect(title, path).toBeTruthy();
      expect(titles.has(title!), `${path} duplicates the title of ${titles.get(title!)}`).toBe(false);
      titles.set(title!, path);
      expect(attr(html, /<meta name="description" content="([^"]+)"/), path).toBeTruthy();
      const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
      expect(canonical && new URL(canonical).pathname, path).toBe(path);
      expect(html, path).toContain('property="og:title"');
      expect(html, `${path} share image`).toContain('property="og:image"');
      expect((html.match(/<h1[\s>]/g) ?? []).length, `${path} H1 count`).toBe(1);
      for (const m of html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)) expect(() => JSON.parse(m[1]), path).not.toThrow();
      expect(html, path).not.toMatch(/noindex/);
    }
  });

  test("aliases redirect permanently to a working page", async ({ request }) => {
    for (const r of ALIAS_REDIRECTS) {
      const res = await request.get(r.source, { maxRedirects: 0 });
      expect(res.status(), r.source).toBe(308);
      expect(res.headers()["location"], r.source).toBe(r.destination);
      expect((await request.get(r.destination)).status(), r.destination).toBe(200);
    }
  });

  test("addresses with capitals redirect once to the lowercase page, keeping the query", async ({ request }) => {
    for (const [from, to] of [
      ["/JPG-to-PNG", "/jpg-to-png"],
      ["/Tools/Image", "/tools/image"],
      ["/Guides", "/guides"],
      ["/Resize-Image?width=640&height=480", "/resize-image?width=640&height=480"],
    ]) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(308);
      expect(new URL(res.headers()["location"], "http://x").pathname + new URL(res.headers()["location"], "http://x").search, from).toBe(to);
    }
    expect((await request.get("/Nope-Page")).status()).toBe(404);
    // Lowercase pages and files are untouched.
    expect((await request.get("/jpg-to-png", { maxRedirects: 0 })).status()).toBe(200);
    expect((await request.get("/brand/logo-horizontal-black.svg", { maxRedirects: 0 })).status()).toBe(200);
  });

  test("unknown, planned and unsupported routes return 404", async ({ request }) => {
    for (const p of ["/nope", "/heic-to-jpg", "/pdf-to-word", "/wav-to-mp3", "/tools/video", "/compress-image-to-77kb", "/png-to-png"]) {
      expect((await request.get(p)).status(), p).toBe(404);
    }
  });

  test("no broken internal links, and every sitemap page is reachable by links from the homepage", async ({ request }) => {
    const sitemap = new Set(await sitemapPaths(request));
    const seen = new Set<string>(["/"]);
    const queue = ["/"];
    const broken: string[] = [];
    while (queue.length) {
      const path = queue.shift()!;
      const res = await request.get(path);
      if (res.status() !== 200) {
        broken.push(`${path} ${res.status()}`);
        continue;
      }
      if (!(res.headers()["content-type"] ?? "").includes("text/html")) continue;
      for (const href of links(await res.text())) {
        const clean = href.replace(/\/$/, "") || "/";
        if (!seen.has(clean) && !clean.startsWith("/_next") && !/\.\w+$/.test(clean)) {
          seen.add(clean);
          queue.push(clean);
        }
      }
    }
    expect(broken).toEqual([]);
    expect([...sitemap].filter((p) => !seen.has(p)), "sitemap pages with no link to them").toEqual([]);
  });

  test("shared settings never change the canonical URL", async ({ request }) => {
    const html = await (await request.get("/resize-image?width=640&height=480")).text();
    expect(new URL(attr(html, /<link rel="canonical" href="([^"]+)"/)!).pathname).toBe("/resize-image");
  });

  test("build identifier: /version.json, meta tag and footer agree", async ({ request }) => {
    const v = await (await request.get("/version.json")).json();
    expect(v.build).toMatch(/^\d+\.\d+\.\d+\+[0-9a-f]{7}$/);
    expect(v.build).toBe(`${v.version}+${v.commit}`);
    const html = await (await request.get("/")).text();
    expect(html).toContain(`<meta name="convero-build" content="${v.build}"/>`);
    expect(html).toContain(`v${v.version}`);
  });

  test("/api/version: only the release fields, never cached", async ({ request }) => {
    const res = await request.get("/api/version");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const v = await res.json();
    expect(Object.keys(v).sort()).toEqual(["availableTools", "builtAt", "commit", "presetLandingPages", "version"]);
    expect(v.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(v.commit).toMatch(/^[0-9a-f]{7}$/);
    expect(Number.isNaN(Date.parse(v.builtAt))).toBe(false);
    expect(v.availableTools).toBe(AVAILABLE_TOOLS.length);
    expect(v.presetLandingPages).toBe(PRESETS.length);
    // Matches the static build identifier from the same build.
    const s = await (await request.get("/version.json")).json();
    expect(`${v.version}+${v.commit}`).toBe(s.build);
  });

  test("security headers are sent", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'self'");
  });
});

const PAGES = ["/", "/jpg-to-png", "/compress-image-to-100kb", "/png-converter", "/merge-pdf", "/tools", "/privacy"];
const WIDTHS = [320, 375, 390, 768, 1024, 1440, 1920];

test("no horizontal overflow at any width", async ({ page }) => {
  await guard(page);
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const p of PAGES) {
      await page.goto(p);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `${p} at ${w}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("accessibility: no serious or critical axe violations", async ({ page }) => {
  await guard(page);
  // Settled colours only: mid-fade frames of the hero animation are not what visitors read.
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const p of PAGES) {
    await page.goto(p);
    await converterReady(page);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).exclude(".adsbygoogle").analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${p}: ${v.id} (${v.nodes.length}) ${v.help}: ${v.nodes.map((n) => `${n.target.join(" > ")} ${n.failureSummary?.split("\n")[1] ?? ""}`).join("; ")}`)).toEqual([]);
  }
});
