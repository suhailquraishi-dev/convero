/**
 * Connected journeys: format switching with files kept, next actions without re-uploading,
 * batch to PDF and ZIP, sample files and the "leave with unsaved work" guard.
 */
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import { addFiles, converter, guard, imageSize, magic, runAndDownload, sample } from "./helpers";

test("operation-specific button labels", async ({ page }) => {
  await guard(page);
  await page.goto("/compress-image");
  await addFiles(page, [sample("convero-sample-photo.jpg"), sample("convero-sample-graphic.png")]);
  await expect(converter(page).getByTestId("run")).toHaveText("Compress 2 images");
  await page.goto("/mp4-to-wav");
  await addFiles(page, [sample("convero-sample-clip.mp4")]);
  await expect(converter(page).getByTestId("run")).toHaveText("Extract audio to WAV");
});

test("convert, then compress the result without uploading again", async ({ page }) => {
  await guard(page);
  await page.goto("/jpg-to-png");
  await addFiles(page, [sample("convero-sample-photo.jpg")]);
  await runAndDownload(page);
  await converter(page).getByRole("button", { name: /Continue with .* in another tool/ }).first().click();
  await converter(page).getByRole("dialog").getByText("Compress", { exact: true }).first().click();
  await expect(page).toHaveURL(/\/compress-image$/);
  await expect(converter(page).getByText("convero-sample-photo.png").first()).toBeVisible();
  const out = await runAndDownload(page);
  expect(magic(out.buf)).toBe("webp");
  expect(new URL(page.url()).search).toBe(""); // nothing about the file in the URL
});

test("format switcher keeps the files and updates the URL; reverse works", async ({ page }) => {
  await guard(page);
  await page.goto("/jpg-to-png");
  await addFiles(page, [sample("convero-sample-photo.jpg")]);
  await page.getByLabel("Convert to", { exact: true }).selectOption("webp");
  await expect(page).toHaveURL(/\/jpg-to-webp$/);
  await expect(converter(page).getByText("convero-sample-photo.jpg").first()).toBeVisible();
  await page.getByRole("button", { name: /^Reverse: WebP to JPG/ }).click();
  await expect(page).toHaveURL(/\/webp-to-jpg$/);
});

test("several images into one PDF", async ({ page }) => {
  await guard(page);
  await page.goto("/images-to-pdf");
  await addFiles(page, [sample("convero-sample-photo.jpg"), sample("convero-sample-graphic.png"), sample("convero-sample-graphic.webp")]);
  const out = await runAndDownload(page);
  expect((await PDFDocument.load(out.buf)).getPageCount()).toBe(3);
});

test("batch convert, then download everything as one ZIP", async ({ page }) => {
  await guard(page);
  await page.goto("/convert-to-jpg");
  await addFiles(page, [sample("convero-sample-graphic.png"), sample("convero-sample-graphic.webp"), sample("convero-sample-graphic.bmp")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByTestId("download-result")).toHaveCount(3, { timeout: 30_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), converter(page).getByRole("button", { name: /Download all \(3\) as ZIP/ }).click()]);
  const zip = await JSZip.loadAsync(await (await import("node:fs")).promises.readFile((await dl.path())!));
  const names = Object.keys(zip.files);
  expect(names).toHaveLength(3);
  for (const n of names) expect(magic(Buffer.from(await zip.files[n].async("uint8array")))).toBe("jpg");
});

test("sample file button runs the real tool", async ({ page }) => {
  await guard(page);
  await page.goto("/resize-image-to-1080x1080");
  await converter(page).getByRole("button", { name: "Try with a sample file" }).click();
  const out = await runAndDownload(page);
  expect(imageSize(out.buf)).toEqual({ w: 1080, h: 1080 });
});

test("leaving with results that were not downloaded asks first", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  await addFiles(page, [sample("convero-sample-graphic.png")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByTestId("download-result")).toBeVisible();
  let asked = "";
  page.once("dialog", (d) => {
    asked = d.message();
    void d.dismiss();
  });
  await page.locator("footer").getByRole("link", { name: "Help" }).click();
  expect(asked).toMatch(/not been downloaded/);
  await expect(page).toHaveURL(/\/png-to-jpg$/);
});

test("privacy and cookie choices can be reopened from the footer", async ({ page }) => {
  // Google's consent script is blocked here, so the link falls back to the cookie policy section.
  await guard(page);
  await page.goto("/");
  await page.locator("footer").getByRole("button", { name: "Privacy and cookie choices" }).click();
  await expect(page).toHaveURL(/\/cookies#choices$/);
});

test("request a tool is offered when search finds nothing, without asking for a file", async ({ page }) => {
  await guard(page);
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("pdf to word");
  const link = page.getByRole("link", { name: "Request a tool" });
  await expect(link).toBeVisible();
  expect(await link.getAttribute("href")).not.toContain("word"); // public tracker: the search text is not copied
});
