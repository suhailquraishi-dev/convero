/**
 * Every route added by the search-first work, opened in a real browser and used with a real file:
 * presets (size and dimensions), "convert to" pages and format hubs.
 */
import { expect, test } from "@playwright/test";
import { HUBS, PRESETS } from "../../src/lib/landing";
import { AVAILABLE_TOOLS } from "../../src/lib/registry";
import { addFiles, converter, guard, imageSize, magic, runAndDownload, sample } from "./helpers";

for (const p of PRESETS) {
  test(`preset ${p.slug}`, async ({ page }) => {
    const g = await guard(page);
    await page.goto(`/${p.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await addFiles(page, [sample("convero-sample-photo.jpg")]);
    const out = await runAndDownload(page);
    if (p.settings.targetKB) {
      expect(out.buf.length).toBeLessThanOrEqual(Number(p.settings.targetKB) * 1024);
      await expect(converter(page).getByText("Done").first()).toBeVisible();
    } else {
      expect(imageSize(out.buf)).toEqual({ w: p.settings.width, h: p.settings.height });
    }
    expect(g.errors).toEqual([]);
  });
}

for (const t of AVAILABLE_TOOLS.filter((x) => x.destination)) {
  test(`destination page ${t.slug}`, async ({ page }) => {
    await guard(page);
    await page.goto(`/${t.slug}`);
    const input = t.output === "wav" ? "convero-sample-clip.webm" : "convero-sample-graphic.webp";
    await addFiles(page, [sample(input)]);
    const out = await runAndDownload(page);
    expect(magic(out.buf)).toBe(t.output);
  });
}

const HUB_SAMPLE: Record<string, string> = {
  png: "convero-sample-graphic.png",
  jpg: "convero-sample-photo.jpg",
  webp: "convero-sample-graphic.webp",
  svg: "convero-sample-logo.svg",
  gif: "convero-sample-animation.gif",
  pdf: "convero-sample-document-1.pdf",
  wav: "convero-sample-tone.wav",
  json: "convero-sample-data.json",
};

for (const h of HUBS) {
  test(`hub ${h.slug}`, async ({ page }) => {
    await guard(page);
    await page.goto(`/${h.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(new RegExp(`${h.format} converter`, "i"));
    // The hub's own links lead to working tools.
    const first = h.from[0] ?? h.to[0] ?? h.edit[0];
    await expect(page.locator(`main a[href="/${first.slug}"]`).first()).toBeVisible();
    // Dropping a file picks a sensible tool and converts it.
    await addFiles(page, [sample(HUB_SAMPLE[h.format])]);
    await converter(page).getByTestId("run").click();
    await expect(converter(page).getByTestId("download-result").first()).toBeVisible({ timeout: 45_000 });
  });
}
