/**
 * Failure paths and limits: corrupt and mislabelled files, passwords, transparency, size
 * targets, partial batch failure, cancellation, archives, offline use, privacy and keyboard.
 */
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "pdf-lib";
import { addFiles, converter, fixture, guard, imageSize, magic, reveal, runAndDownload, sample } from "./helpers";

test("corrupt PNG fails with a clear message", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  await addFiles(page, [fixture("corrupt.png")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByText(/could not be decoded|not really an image/i).first()).toBeVisible();
  await expect(converter(page).getByText("Failed").first()).toBeVisible();
});

test("a JPEG named .png is detected by its content and still converts", async ({ page }) => {
  await guard(page);
  await page.goto("/convert-to-png");
  await addFiles(page, [{ name: "mislabelled.png", mimeType: "image/png", buffer: fs.readFileSync(sample("convero-sample-photo.jpg")) }]);
  const out = await runAndDownload(page);
  expect(magic(out.buf)).toBe("png");
  expect(imageSize(out.buf)).toEqual({ w: 800, h: 500 });
});

test("a file the tool cannot take is marked, not converted", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  await addFiles(page, [sample("convero-sample-tone.mp3")]);
  await expect(converter(page).getByText(/Not supported|isn.t a PNG|not a PNG/i).first()).toBeVisible();
});

test("password-protected PDF explains what to do", async ({ page }) => {
  await guard(page);
  await page.goto("/merge-pdf");
  await addFiles(page, [fixture("encrypted.pdf"), sample("convero-sample-document-2.pdf")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByText(/password protected/i).first()).toBeVisible();
});

test("corrupt PDF fails cleanly", async ({ page }) => {
  const g = await guard(page);
  await page.goto("/split-pdf");
  await addFiles(page, [fixture("corrupt.pdf")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByText("Failed").first()).toBeVisible();
  expect(g.errors).toEqual([]);
});

test("transparent PNG to JPG gets a solid background", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  await addFiles(page, [fixture("alpha.png")]);
  const out = await runAndDownload(page);
  expect(magic(out.buf)).toBe("jpg");
  // Read a transparent corner pixel back in the browser: it must be white, not black.
  const px = await page.evaluate(async (b64) => {
    const blob = await (await fetch(`data:image/jpeg;base64,${b64}`)).blob();
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0);
    return [...ctx.getImageData(2, 2, 1, 1).data];
  }, out.buf.toString("base64"));
  expect(px[0]).toBeGreaterThan(240);
  expect(px[1]).toBeGreaterThan(240);
  expect(px[2]).toBeGreaterThan(240);
});

test("animated GIF: only the first frame is kept, and the result says so", async ({ page }) => {
  await guard(page);
  await page.goto("/gif-to-png");
  await addFiles(page, [sample("convero-sample-animation.gif")]);
  await runAndDownload(page);
  await expect(converter(page).getByText(/Only the first frame/i)).toBeVisible();
});

test("target size that is reached is reported, and the file really fits", async ({ page }) => {
  await guard(page);
  await page.goto("/compress-image-to-20kb");
  // The preset is stated before a file is chosen, and editable once one is.
  await expect(page.getByText("The target is 20 KB.")).toBeVisible();
  await addFiles(page, [sample("convero-sample-photo.jpg")]);
  await expect(converter(page).getByLabel("Target size")).toHaveValue("20");
  const out = await runAndDownload(page);
  expect(out.buf.length).toBeLessThanOrEqual(20 * 1024);
  await expect(converter(page).getByText(/Target of 20(\.0+)? KB reached/)).toBeVisible();
  await expect(converter(page).getByText("Done").first()).toBeVisible();
});

test("an impossible target is never shown as a success", async ({ page }) => {
  await guard(page);
  await page.goto("/compress-image?targetKB=5&format=png");
  await addFiles(page, [sample("convero-sample-photo.jpg")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByText("Over target").first()).toBeVisible({ timeout: 30_000 });
  await expect(converter(page).getByText(/over the 5(\.0+)? KB target|could not be reached/i).first()).toBeVisible();
});

test("a resize too large for a browser is refused with a message", async ({ page }) => {
  await guard(page);
  await page.goto("/resize-image?resize=dimensions&width=16000&height=16000&fit=stretch");
  await addFiles(page, [sample("convero-sample-graphic.png")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByText(/more than a browser can safely handle/i).first()).toBeVisible();
});

test("mixed batch: one bad file fails, the rest convert", async ({ page }) => {
  await guard(page);
  await page.goto("/convert-to-jpg");
  await addFiles(page, [sample("convero-sample-graphic.png"), fixture("corrupt.png"), sample("convero-sample-graphic.webp")]);
  await expect(converter(page).getByTestId("run")).toHaveText(/Convert 3 files to JPG/);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByText("Failed")).toHaveCount(1, { timeout: 30_000 });
  await expect(converter(page).getByTestId("download-result")).toHaveCount(2);
});

test("repeated conversions give the same result", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-webp");
  await addFiles(page, [sample("convero-sample-graphic.png")]);
  const a = await runAndDownload(page);
  await (await reveal(page, converter(page).getByRole("button", { name: /Convert to WebP again/ }).first())).click();
  await expect(converter(page).getByText("Done").first()).toBeVisible();
  const again = await reveal(page, converter(page).getByTestId("download-result").first());
  const [dl] = await Promise.all([page.waitForEvent("download"), again.click()]);
  const b = fs.readFileSync((await dl.path())!);
  expect(b.length).toBe(a.buf.length);
});

test("cancelling a running job stops it", async ({ page }) => {
  await guard(page);
  await page.goto("/pdf-to-png?dpi=300");
  // A 3-page sample renders in under a second, so the job can end before the click lands:
  // make a 60-page document so there is always a running job to cancel.
  const src = await PDFDocument.load(fs.readFileSync(sample("convero-sample-document-1.pdf")));
  const doc = await PDFDocument.create();
  for (let i = 0; i < 20; i++) for (const p of await doc.copyPages(src, src.getPageIndices())) doc.addPage(p);
  await addFiles(page, [{ name: "long-document.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) }]);
  await converter(page).getByTestId("run").click();
  const cancel = converter(page).getByRole("button", { name: /^Cancel/ }).first();
  await (await reveal(page, cancel)).click({ timeout: 5_000 });
  await expect(converter(page).getByText("Cancelled").first()).toBeVisible();
  await expect(converter(page).getByTestId("download-result")).toHaveCount(0);
});

test("archive paths are made safe", async ({ page }) => {
  await guard(page);
  await page.goto("/extract-zip");
  await addFiles(page, [fixture("zip-slip.zip")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByTestId("download-result").first()).toBeVisible();
  const text = await converter(page).locator("body").innerText();
  expect(text).not.toContain("..");
  expect(text).toContain("evil.txt");
});

test("an archive that expands past the limit is refused", async ({ page }) => {
  await guard(page);
  await page.goto("/extract-zip");
  await addFiles(page, [fixture("zip-bomb.zip")]);
  await converter(page).getByTestId("run").click();
  await expect(converter(page).getByText(/too much to unpack safely/i).first()).toBeVisible({ timeout: 45_000 });
});

test("corrupt ZIP, corrupt MP3 and a video without sound fail with messages", async ({ page }) => {
  await guard(page);
  for (const [slug, file, msg] of [
    ["extract-zip", "corrupt.zip", /could not be opened/i],
    ["mp3-to-wav", "corrupt.mp3", /could not be decoded|damaged/i],
    ["mp4-to-wav", "silent-video.mp4", /no sound track/i],
    ["webm-to-wav", "silent-video.webm", /no sound track/i],
  ] as const) {
    await page.goto(`/${slug}`);
    await addFiles(page, [fixture(file)]);
    await converter(page).getByTestId("run").click();
    await expect(converter(page).getByText(msg).first()).toBeVisible();
  }
});

test("a truncated MP3 converts the part that is there", async ({ page }) => {
  await guard(page);
  await page.goto("/mp3-to-wav");
  await addFiles(page, [fixture("truncated.mp3")]);
  const out = await runAndDownload(page);
  expect(magic(out.buf)).toBe("wav");
});

test("works offline once the page has loaded", async ({ page, context, browserName }) => {
  // Playwright's WebKit offline mode also blocks reading local files (blob loads fail with
  // "WebKit encountered an internal error"), which real Safari does not do. Needs a real-device check.
  test.fixme(browserName === "webkit", "WebKit offline emulation blocks local file reads");
  await guard(page);
  await page.goto("/jpg-to-png");
  // Give the idle-time engine preload a moment, then cut the network.
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await addFiles(page, [sample("convero-sample-photo.jpg")]);
  const out = await runAndDownload(page);
  expect(magic(out.buf)).toBe("png");
  await context.setOffline(false);
});

test("files never leave the browser", async ({ page }) => {
  const g = await guard(page);
  // Usage counts (GoatCounter) and error reports (Sentry) are allowed when configured, but may
  // never carry the file, its name or its content.
  const TELEMETRY = /\.goatcounter\.com$|\.sentry\.io$/;
  const bodies: number[] = [];
  const sent: string[] = [];
  page.on("request", (r) => {
    const host = new URL(r.url()).hostname;
    const body = r.postDataBuffer();
    if (TELEMETRY.test(host)) sent.push(r.url() + (body ? body.toString("latin1") : ""));
    if (body && !TELEMETRY.test(host)) bodies.push(body.length);
  });
  await page.goto("/merge-pdf");
  await addFiles(page, [sample("convero-sample-document-1.pdf"), sample("convero-sample-document-2.pdf")]);
  await runAndDownload(page);
  expect(g.posts.filter((p) => !/\/api\/\d+\/envelope\/$/.test(p))).toEqual([]);
  expect(bodies).toEqual([]);
  expect(sent.filter((s) => /convero-sample-document|%PDF/.test(s))).toEqual([]);
  // Only the site itself, blocked ad hosts and the telemetry hosts were contacted.
  expect(g.external.filter((h) => !/google|doubleclick|adtrafficquality/.test(h) && !TELEMETRY.test(h))).toEqual([]);
});

test("invalid shared settings are ignored", async ({ page }) => {
  await guard(page);
  await page.goto("/resize-image?resize=dimensions&width=-5&height=abc&fit=evil&quality=999");
  await addFiles(page, [sample("convero-sample-graphic.png")]);
  await expect(converter(page).getByLabel("Width", { exact: true })).toHaveValue("1280");
  await expect(converter(page).getByLabel("Fit", { exact: true })).toHaveValue("contain");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", /\/resize-image$/);
});

test("keyboard: search opens with Ctrl+K and Enter opens a preset", async ({ page }) => {
  await guard(page);
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("photo under 100kb");
  await expect(page.getByRole("option").first()).toContainText("Compress image to 100 KB");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/compress-image-to-100kb$/);
  await expect(page.getByText("The target is 100 KB.")).toBeVisible();
});

test("keyboard: the file picker button is reachable and labelled", async ({ page }) => {
  await guard(page);
  await page.goto("/png-to-jpg");
  const choose = converter(page).getByRole("button", { name: /choose|select|browse/i }).first();
  await choose.focus();
  await expect(choose).toBeFocused();
});

test("metadata removal really strips EXIF", async ({ page }) => {
  await guard(page);
  await page.goto("/remove-image-metadata");
  await addFiles(page, [fixture("with-exif.jpg")]);
  expect(fs.readFileSync(fixture("with-exif.jpg")).includes(Buffer.from("Exif"))).toBe(true);
  const out = await runAndDownload(page);
  expect(magic(out.buf)).toBe("jpg");
  expect(out.buf.includes(Buffer.from("Exif"))).toBe(false);
});
