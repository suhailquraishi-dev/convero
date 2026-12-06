/** Counting only happens in production on the canonical host; /internal excludes a browser. */
import { expect, test } from "@playwright/test";
import { addFiles, guard, runAndDownload, sample } from "./helpers";

test("a local build sends no statistics or ad measurement at all", async ({ page }) => {
  const g = await guard(page);
  await page.goto("/jpg-to-png?utm_source=google&utm_medium=cpc&gclid=test");
  await addFiles(page, [sample("convero-sample-photo.jpg")]);
  await runAndDownload(page);
  expect(g.external.filter((h) => /goatcounter|googletagmanager|google-analytics|googleadservices/.test(h))).toEqual([]);
});

test("/internal marks this browser as internal and is not indexed", async ({ page }) => {
  await guard(page);
  await page.goto("/internal");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const status = page.getByTestId("internal-status");
  await expect(status).toContainText("Not counted");
  await page.getByRole("button", { name: "Exclude this browser" }).click();
  await expect(status).toHaveText("Not counted: this browser is marked internal.");
  expect(await page.evaluate(() => localStorage.getItem("convero-internal"))).toBe("1");
  await page.getByRole("button", { name: "Count this browser again" }).click();
  expect(await page.evaluate(() => localStorage.getItem("convero-internal"))).toBeNull();
});
