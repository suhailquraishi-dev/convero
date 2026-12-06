/** Phone-sized emulation (Pixel 7, iPhone 15). Real devices still need a manual pass. */
import { expect, test } from "@playwright/test";
import { addFiles, converter, guard, magic, runAndDownload, sample } from "./helpers";

test("convert on a phone", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  await addFiles(page, [sample("convero-sample-graphic.png")]);
  const out = await runAndDownload(page);
  expect(magic(out.buf)).toBe("jpg");
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("tap targets of the main actions are at least 40 px", async ({ page }) => {
  await guard(page);
  await page.goto("/merge-pdf");
  await addFiles(page, [sample("convero-sample-document-1.pdf"), sample("convero-sample-document-2.pdf")]);
  const box = await converter(page).getByTestId("run").boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(40);
});

test("search works from the mobile menu", async ({ page }) => {
  await guard(page);
  await page.goto("/");
  await page.getByRole("button", { name: /search/i }).first().click();
  await page.keyboard.type("combine pdfs");
  await page.getByRole("option").first().click();
  await expect(page).toHaveURL(/\/merge-pdf$/);
});
