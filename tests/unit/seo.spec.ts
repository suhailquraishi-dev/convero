/** SEO and content integrity checks that run without a browser: guides, research numbers, crawler policy, llms.txt, schema. */
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import robots from "../../src/app/robots";
import { SEARCH_CRAWLERS, TRAINING_CRAWLERS, trainingPolicy } from "../../src/lib/crawlers";
import { GUIDES, guideLinks } from "../../src/lib/guides";
import { llmsText } from "../../src/lib/llms";
import { AVAILABLE_TOOLS, LIVE_CATEGORIES, PLANNED_TOOLS } from "../../src/lib/registry";
import { SLUG_PAGES } from "../../src/lib/routes";
import { organizationLd, websiteLd } from "../../src/lib/schema";
import { LEGAL_PAGES } from "../../src/lib/site";

const PAGES = new Set([
  "/",
  "/tools",
  "/convert",
  "/help",
  "/guides",
  ...LEGAL_PAGES.map((p) => p.href),
  ...LIVE_CATEGORIES.map((c) => `/tools/${c.id}`),
  ...SLUG_PAGES.map((s) => `/${s}`),
  ...GUIDES.map((g) => `/guides/${g.slug}`),
]);

const guideText = (g: (typeof GUIDES)[number]) =>
  [g.title, g.description, g.answer, ...g.sections.flatMap((s) => [s.heading, ...(s.body ?? []), ...(s.list ?? []), ...(s.table ? [s.table.caption, ...s.table.head, ...s.table.rows.flat().map(String)] : [])])].join("\n");

test("guides: unique slugs and titles, real dates, links only to published pages", () => {
  expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(GUIDES.length);
  expect(new Set(GUIDES.map((g) => g.title)).size).toBe(GUIDES.length);
  for (const g of GUIDES) {
    expect(g.published, g.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(g.updated >= g.published, g.slug).toBe(true);
    expect(g.description.length, `${g.slug} description`).toBeLessThanOrEqual(170);
    expect(g.tools.length, g.slug).toBeGreaterThan(0);
    for (const href of guideLinks(g)) expect(PAGES.has(href), `${g.slug} links to ${href}`).toBe(true);
  }
});

test("no long dashes in guides or llms.txt", () => {
  for (const g of GUIDES) expect(guideText(g), g.slug).not.toMatch(/[–—]/);
  expect(llmsText()).not.toMatch(/[–—]/);
});

test("research numbers match the recorded benchmark run", () => {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "../../docs/growth/research/image-benchmark-2026-12-06.json"), "utf8"));
  const kb = (n: number) => `${Math.round(n).toLocaleString("en-US")} KB`;
  const bench = GUIDES.find((g) => g.slug === "image-format-size-benchmark")!;
  const study1 = bench.sections.find((s) => s.heading.startsWith("Study 1"))!.table!;
  const cols = ["photo", "graphic", "screenshot"];
  for (const row of study1.rows) {
    const format = String(row[0]);
    cols.forEach((image, i) => {
      const r = raw.study1.find((x: { image: string; format: string }) => x.image === image && x.format === format);
      expect(String(row[i + 1]).startsWith(kb(r.kb)), `${format} ${image}`).toBe(true);
    });
  }
  const study2 = bench.sections.find((s) => s.heading.startsWith("Study 2"))!.table!;
  for (const row of study2.rows) {
    const q = Number(row[0]);
    const jpg = raw.study2.find((x: { format: string; quality: number }) => x.format === "JPG" && x.quality === q);
    const webp = raw.study2.find((x: { format: string; quality: number }) => x.format === "WebP" && x.quality === q);
    expect(row[1], `JPG q${q}`).toBe(kb(jpg.kb));
    expect(row[3], `WebP q${q}`).toBe(kb(webp.kb));
  }
  const target = GUIDES.find((g) => g.slug === "compress-image-to-file-size")!.sections.find((s) => s.table)!.table!;
  for (const row of target.rows) {
    const r = raw.study3.find((x: { size: string; targetKB: number }) => x.size === String(row[0]).replace(" × ", "x") && `${x.targetKB} KB` === row[1]);
    expect(row[2], `${row[0]} ${row[1]}`).toBe(`${r.resultKB.toFixed(1)} KB`);
    expect(row[3]).toBe(r.reached ? "Yes" : "No");
    expect(Number(row[4])).toBe(r.quality);
  }
});

test("crawler policy: search crawlers always allowed, training crawlers only blocked on request", () => {
  expect(trainingPolicy(undefined)).toBe("allow");
  expect(trainingPolicy("BLOCK")).toBe("block");
  expect(trainingPolicy("nonsense")).toBe("allow");
  for (const policy of ["allow", "block"]) {
    const before = process.env.CONVERO_AI_TRAINING_CRAWLERS;
    process.env.CONVERO_AI_TRAINING_CRAWLERS = policy;
    const rules = [robots().rules].flat();
    process.env.CONVERO_AI_TRAINING_CRAWLERS = before;
    const search = rules.find((r) => [r.userAgent].flat().includes("OAI-SearchBot"))!;
    expect(search.allow).toBe("/");
    expect(search.disallow).toBeUndefined();
    for (const bot of SEARCH_CRAWLERS) expect([search.userAgent].flat()).toContain(bot);
    const training = rules.find((r) => [r.userAgent].flat().includes("GPTBot"))!;
    for (const bot of TRAINING_CRAWLERS) expect([training.userAgent].flat()).toContain(bot);
    expect(policy === "block" ? training.disallow : training.allow).toBe("/");
    expect(rules.find((r) => r.userAgent === "*")!.allow).toBe("/");
  }
  const overlap = SEARCH_CRAWLERS.filter((b) => (TRAINING_CRAWLERS as readonly string[]).includes(b));
  expect(overlap).toEqual([]);
});

test("llms.txt lists every working tool and no planned one", () => {
  const text = llmsText();
  for (const t of AVAILABLE_TOOLS) expect(text, t.slug).toContain(`/${t.slug})`);
  for (const t of PLANNED_TOOLS) expect(text, t.slug).not.toContain(`/${t.slug})`);
});

test("site schema states facts only: no ratings, reviews, prices beyond free, or addresses", () => {
  const json = JSON.stringify([organizationLd(), websiteLd()]);
  for (const banned of ["aggregateRating", "review", "address", "award", "foundingDate", "numberOfEmployees"]) expect(json).not.toContain(banned);
  expect(organizationLd().sameAs).toContain("https://github.com/suhailquraishi-dev/convero");
});
