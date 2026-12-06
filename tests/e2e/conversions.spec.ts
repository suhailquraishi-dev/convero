/**
 * Every available tool, run with a real sample file in a real browser. The downloaded output is
 * checked for its actual type and properties: pixel size, page count, sample rate, entries.
 */
import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import fs from "node:fs";
import { AVAILABLE_TOOLS, type Tool } from "../../src/lib/registry";
import { samplesFor } from "../../src/lib/samples";
import { addFiles, converter, guard, imageSize, magic, runAndDownload, sample, wavInfo } from "./helpers";

const SIZES: Record<string, { w: number; h: number }> = {
  "convero-sample-graphic.png": { w: 400, h: 300 },
  "convero-sample-graphic.webp": { w: 400, h: 300 },
  "convero-sample-graphic.avif": { w: 400, h: 300 },
  "convero-sample-graphic.bmp": { w: 200, h: 150 },
  "convero-sample-animation.gif": { w: 120, h: 120 },
  "convero-sample-photo.jpg": { w: 800, h: 500 },
  "convero-sample-icon.ico": { w: 48, h: 48 },
};
const RATES: Record<string, number> = {
  "convero-sample-tone.mp3": 44100,
  "convero-sample-tone.ogg": 44100,
  "convero-sample-tone.flac": 22050,
  "convero-sample-tone.m4a": 44100,
  "convero-sample-tone.aac": 44100,
  "convero-sample-clip.mp4": 44100,
  "convero-sample-clip.webm": 48000,
  "convero-sample-clip.mov": 44100,
};
const PDF_PAGES: Record<string, number> = { "convero-sample-document-1.pdf": 3, "convero-sample-document-2.pdf": 2 };

async function check(tool: Tool, inputs: string[], out: { name: string; buf: Buffer }) {
  const kind = magic(out.buf);
  const first = inputs[0];
  const inSize = SIZES[first];
  switch (tool.slug) {
    case "compress-image":
      expect(kind).toBe("webp");
      expect(out.buf.length).toBeLessThan(fs.statSync(sample(first)).size);
      expect(imageSize(out.buf)).toEqual(inSize);
      return;
    case "resize-image":
      expect(imageSize(out.buf)).toEqual({ w: inSize.w / 2, h: inSize.h / 2 });
      return;
    case "crop-image": {
      const s = imageSize(out.buf);
      expect(s.w).toBe(s.h);
      expect(s.w).toBe(Math.min(inSize.w, inSize.h));
      return;
    }
    case "rotate-image":
      expect(imageSize(out.buf)).toEqual({ w: inSize.h, h: inSize.w });
      return;
    case "flip-image":
      expect(imageSize(out.buf)).toEqual(inSize);
      return;
    case "remove-image-metadata":
      expect(kind).toBe("jpg");
      expect(out.buf.includes(Buffer.from("Exif"))).toBe(false);
      return;
    case "merge-pdf": {
      const doc = await PDFDocument.load(out.buf);
      expect(doc.getPageCount()).toBe(inputs.reduce((n, f) => n + PDF_PAGES[f], 0));
      return;
    }
    case "split-pdf":
      // Default: every page on its own. The first output is page 1.
      expect((await PDFDocument.load(out.buf)).getPageCount()).toBe(1);
      expect(out.name).toContain("page-1");
      return;
    case "extract-pdf-pages":
      expect((await PDFDocument.load(out.buf)).getPageCount()).toBe(1);
      return;
    case "delete-pdf-pages":
      expect((await PDFDocument.load(out.buf)).getPageCount()).toBe(PDF_PAGES[first] - 1);
      return;
    case "rotate-pdf": {
      const doc = await PDFDocument.load(out.buf);
      expect(doc.getPages().every((p) => p.getRotation().angle % 360 === 90)).toBe(true);
      return;
    }
    case "images-to-pdf":
      expect((await PDFDocument.load(out.buf)).getPageCount()).toBe(inputs.length);
      return;
    case "pdf-to-text":
      expect(out.buf.toString("utf8").trim().length).toBeGreaterThan(20);
      return;
    case "trim-audio": {
      const w = wavInfo(out.buf);
      expect(w.rate).toBe(RATES[first]);
      expect(w.duration).toBeGreaterThan(1.5);
      return;
    }
    case "json-formatter":
      expect(() => JSON.parse(out.buf.toString("utf8"))).not.toThrow();
      expect(out.buf.toString("utf8")).toContain("\n  ");
      return;
    case "csv-to-json": {
      const rows = JSON.parse(out.buf.toString("utf8"));
      expect(Array.isArray(rows)).toBe(true);
      expect(rows[0]).toHaveProperty("name", "Ada Lovelace");
      expect(rows.find((r: { city: string }) => r.city === "New York, NY")).toBeTruthy();
      return;
    }
    case "json-to-csv":
      expect(out.buf.toString("utf8").split("\n")[0]).toContain(",");
      return;
    case "create-zip": {
      const zip = await JSZip.loadAsync(out.buf);
      expect(Object.keys(zip.files).sort()).toEqual([...inputs].sort());
      return;
    }
    case "extract-zip":
      expect(["convero-sample/readme.txt", "convero-sample/data.csv", "convero-sample/logo.svg"].some((n) => out.name.endsWith(n.split("/")[1]))).toBe(true);
      return;
  }
  // Format conversions.
  expect(kind).toBe(tool.output === "txt" ? "text" : tool.output);
  if (tool.output === "wav") {
    const w = wavInfo(out.buf);
    expect(w.rate, "sample rate kept").toBe(RATES[first]);
    expect(Math.abs(w.duration - 2)).toBeLessThan(0.1);
    return;
  }
  if (tool.slug.startsWith("pdf-to-")) {
    const s = imageSize(out.buf);
    expect(s.w).toBeGreaterThan(500); // 150 dpi page render
    return;
  }
  if (first.endsWith(".svg")) {
    expect(Math.max(...Object.values(imageSize(out.buf)))).toBeGreaterThanOrEqual(1024); // vectors are rasterised at 1024 px or more
    return;
  }
  expect(imageSize(out.buf), "dimensions kept").toEqual(inSize);
}

for (const tool of AVAILABLE_TOOLS) {
  test(`${tool.slug} converts a real file`, async ({ page, browserName }) => {
    const inputs = samplesFor(tool);
    test.skip(!inputs.length, "no sample");
    test.skip(browserName === "webkit" && tool.inputs.length === 1 && ["ogg"].includes(tool.inputs[0]), "Safari cannot decode Ogg Vorbis");
    const g = await guard(page);
    await page.goto(`/${tool.slug}`);
    // Playwright's WebKit build has no AAC decoder (Apple's Safari does), though it claims one.
    // Skip only when this browser really cannot decode the sample, so real Safari still runs it.
    const aacSample = inputs.find((f) => /\.(mov|m4a|mp4|aac)$/.test(f));
    if (aacSample) {
      const bytes = [...fs.readFileSync(sample(aacSample))];
      const decodes = await page.evaluate(async (b) => {
        try {
          await new AudioContext().decodeAudioData(new Uint8Array(b).buffer);
          return true;
        } catch {
          return false;
        }
      }, bytes);
      test.skip(!decodes, "this browser build cannot decode AAC audio");
    }
    await addFiles(page, inputs.map(sample));
    await expect(converter(page).getByTestId("run")).toBeEnabled();
    const out = await runAndDownload(page);
    await check(tool, inputs, out);
    expect(g.errors, "no page errors").toEqual([]);
    expect(g.posts, "nothing sent").toEqual([]);
  });
}
