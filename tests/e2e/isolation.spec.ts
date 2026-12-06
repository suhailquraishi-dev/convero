/**
 * The converter runs on its own origin, in an iframe, away from ads and measurement on the page
 * (src/lib/embed.ts). Locally and in CI the page is localhost and the converter 127.0.0.1, set at
 * build time with NEXT_PUBLIC_SITE_URL and NEXT_PUBLIC_APP_ORIGIN.
 */
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { addFiles, converter, guard, runAndDownload, sample } from "./helpers";

test.describe("http", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "HTTP checks run once");

  test("converter pages carry a strict policy and are not indexed", async ({ page, request }) => {
    await page.goto("/jpg-to-png");
    const src = await page.locator("[data-converter] iframe").getAttribute("src");
    const res = await request.get(new URL(src!, page.url()).href, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const csp = res.headers()["content-security-policy"];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("connect-src 'self' blob: data:");
    expect(csp).toMatch(/script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'(;|$)/);
    expect(csp).toContain("form-action 'none'");
    expect(csp).toMatch(/frame-ancestors 'self' https?:\/\/[^ ;]+/);
    // No third-party host anywhere in the converter's policy.
    // (With one origin, as in previews, the policy names no host at all.)
    expect((csp.match(/https?:\/\/[^ ;]+/g) ?? []).every((o) => o === new URL(page.url()).origin)).toBe(true);
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    const html = await res.text();
    expect(html).not.toMatch(/googlesyndication|googletagmanager|goatcounter|sentry/i);
  });

  test("the converter host serves only the converter, and the site never serves it", async ({ page, request }) => {
    await page.goto("/");
    const src = new URL((await page.locator("[data-converter] iframe").getAttribute("src"))!, page.url());
    test.skip(src.origin === new URL(page.url()).origin, "converter shares the site origin in this build");
    const other = await request.get(`${src.origin}/jpg-to-png`, { maxRedirects: 0 });
    expect(other.status()).toBe(307);
    expect(other.headers()["location"]).toBe(`${new URL(page.url()).origin}/jpg-to-png`);
    const onSite = await request.get("/embed/jpg-to-png", { maxRedirects: 0 });
    expect(onSite.status()).toBe(307);
    expect(onSite.headers()["location"]).toBe(`${src.origin}/embed/jpg-to-png`);
  });
});

test("the page cannot read the converter, and never receives file names", async ({ page }) => {
  await guard(page);
  // Record every message the page receives from the converter.
  await page.addInitScript(() => {
    const w = window as unknown as { __messages: string[] };
    w.__messages = [];
    window.addEventListener("message", (e) => w.__messages.push(JSON.stringify(e.data)), true);
  });
  await page.goto("/png-to-jpg");
  const crossOrigin = await page.evaluate(() => {
    const f = document.querySelector<HTMLIFrameElement>("[data-converter] iframe")!;
    return new URL(f.src).origin !== location.origin;
  });
  const readable = await page.evaluate(() => {
    try {
      return !!document.querySelector<HTMLIFrameElement>("[data-converter] iframe")!.contentDocument;
    } catch {
      return false;
    }
  });
  if (crossOrigin) expect(readable, "page can read the converter document").toBe(false);
  await addFiles(page, [{ name: "private-holiday-2026.png", mimeType: "image/png", buffer: fs.readFileSync(sample("convero-sample-graphic.png")) }]);
  await runAndDownload(page);
  const messages = await page.evaluate(() => (window as unknown as { __messages: string[] }).__messages);
  expect(messages.length).toBeGreaterThan(0);
  expect(messages.filter((m) => /private-holiday|\.png"|PNG\r?\n/i.test(m))).toEqual([]);
});

test("remove all asks inside the converter (browsers block confirm in iframes)", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  await addFiles(page, [sample("convero-sample-graphic.png")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByTestId("download-result")).toBeVisible();
  await converter(page).getByRole("button", { name: /Convert another file|Clear all/ }).first().click();
  const dialog = converter(page).getByRole("alertdialog", { name: "Remove all files?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Remove all" }).click();
  await expect(converter(page).getByTestId("download-result")).toHaveCount(0);
  await expect(converter(page).getByRole("button", { name: /Choose files/ })).toBeVisible();
});

test("a link inside the converter opens on the page, not in the iframe", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  await addFiles(page, [sample("convero-sample-tone.mp3")]);
  const link = converter(page).getByRole("link").first();
  test.skip(!(await link.count()), "no link shown for this case");
  const href = await link.getAttribute("href");
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href!.replace(/[/.?]/g, "\\$&")}$`));
});
