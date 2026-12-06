import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

export const SAMPLES = path.join(__dirname, "../../public/samples");
export const FIXTURES = path.join(__dirname, "../fixtures");
export const sample = (name: string) => path.join(SAMPLES, name);
export const fixture = (name: string) => path.join(FIXTURES, name);

const AD_HOSTS = /googlesyndication|doubleclick|adtrafficquality|fundingchoices|googletagservices|google\.com\/(recaptcha|adsense)/;

/**
 * The converter runs in an iframe on its own origin (src/lib/embed.ts). In CI and locally the page
 * is served from localhost and the converter from 127.0.0.1, so tests cross a real origin boundary.
 */
export const converter = (page: Page): FrameLocator => page.frameLocator("[data-converter] iframe");

/** Waits until the converter has loaded and reported its height (or the page has none). */
export async function converterReady(page: Page) {
  await page.waitForFunction(() => {
    const box = document.querySelector<HTMLElement>("[data-converter]");
    return !box || !!box.style.height;
  });
}

/** The site's and the converter's own hosts. */
const SELF = new Set(["localhost", "127.0.0.1", ...[process.env.BASE_URL, process.env.BASE_APP_URL].filter(Boolean).map((u) => new URL(u!).hostname)]);

/** Blocks ad hosts and records every request that is not to the site or the converter. */
export async function guard(page: Page) {
  const external: string[] = [];
  const posts: string[] = [];
  const errors: string[] = [];
  await page.route(AD_HOSTS, (r) => r.abort());
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.protocol === "blob:" || u.protocol === "data:") return;
    if (!SELF.has(u.hostname)) external.push(u.hostname);
    if (r.method() !== "GET" && r.method() !== "HEAD") posts.push(`${r.method()} ${u.pathname}`);
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return { external, posts, errors };
}

export async function addFiles(page: Page, files: string[] | { name: string; mimeType: string; buffer: Buffer }[]) {
  await converter(page).locator('input[type="file"]').first().setInputFiles(files as never);
}

/**
 * WebKit does not scroll the page for an element inside a cross-origin frame, so the sticky
 * header can cover it: bring it to the middle of the window first, as a visitor would.
 */
export async function reveal(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  const box = await target.boundingBox();
  if (box) await page.evaluate((y) => window.scrollBy(0, y - window.innerHeight / 2), box.y);
  return target;
}

/** Clicks the run button, waits for the first result and downloads it. */
export async function runAndDownload(page: Page) {
  await converter(page).getByTestId("run").click();
  const dl = converter(page).getByTestId("download-result").first();
  await expect(dl).toBeVisible({ timeout: 45_000 });
  await reveal(page, dl);
  const [download] = await Promise.all([page.waitForEvent("download"), dl.click()]);
  const file = await download.path();
  return { name: download.suggestedFilename(), buf: fs.readFileSync(file!) };
}

/** File type from the first bytes. */
export function magic(b: Buffer): string {
  const a = b.subarray(0, 12).toString("latin1");
  if (b[0] === 0x89 && a.slice(1, 4) === "PNG") return "png";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (a.startsWith("RIFF") && a.slice(8, 12) === "WEBP") return "webp";
  if (a.startsWith("RIFF") && a.slice(8, 12) === "WAVE") return "wav";
  if (a.startsWith("%PDF")) return "pdf";
  if (b[0] === 0x50 && b[1] === 0x4b) return "zip";
  return "text";
}

/** Pixel size from PNG, JPEG or WebP headers. */
export function imageSize(b: Buffer): { w: number; h: number } {
  const kind = magic(b);
  if (kind === "png") return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (kind === "jpg") {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const m = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  if (kind === "webp") {
    const chunk = b.subarray(12, 16).toString("latin1");
    if (chunk === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (chunk === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  }
  throw new Error(`No size for ${kind}`);
}

/** WAV header fields and duration. */
export function wavInfo(b: Buffer) {
  const channels = b.readUInt16LE(22);
  const rate = b.readUInt32LE(24);
  const bits = b.readUInt16LE(34);
  const dataSize = b.readUInt32LE(40);
  return { channels, rate, bits, duration: dataSize / (rate * channels * (bits / 8)) };
}
