/** The share button on tool pages: the clean page address, never settings or files. */
import { expect, test } from "@playwright/test";
import { guard } from "./helpers";

test("desktop: share copies the clean page address", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only in Playwright");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await guard(page);
  await page.goto("/resize-image?width=640&height=480");
  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByRole("status")).toContainText("Link copied");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copied).pathname).toBe("/resize-image");
  expect(new URL(copied).search).toBe("");
});

test("touch devices open the system share sheet with the page address", async ({ page }) => {
  await guard(page);
  await page.addInitScript(() => {
    const w = window as unknown as { __shared: ShareData[] };
    w.__shared = [];
    window.matchMedia = ((q: string) => ({ matches: q.includes("coarse"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    Object.defineProperty(navigator, "share", { value: async (d: ShareData) => void w.__shared.push(d), configurable: true });
  });
  await page.goto("/jpg-to-png");
  await page.getByRole("button", { name: "Share" }).click();
  const shared = await page.evaluate(() => (window as unknown as { __shared: ShareData[] }).__shared);
  expect(shared).toHaveLength(1);
  expect(new URL(shared[0].url!).pathname).toBe("/jpg-to-png");
});
