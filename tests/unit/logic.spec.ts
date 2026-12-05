/** Pure logic, run in Node: registry, routes, settings validation, search, archive names, audio headers. */
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { hasAudioTrack, sniffSampleRate } from "../../src/lib/engines/audio-rate";
import { safeEntryName } from "../../src/lib/engines/zip";
import { HUBS, PRESETS } from "../../src/lib/landing";
import { AVAILABLE_TOOLS, getTool, PLANNED_TOOLS, runLabel, settingsFromQuery } from "../../src/lib/registry";
import { ALIAS_REDIRECTS, SLUG_PAGES } from "../../src/lib/routes";
import { searchShortcuts, searchTools } from "../../src/components/CommandPalette";

const SAMPLES = path.join(__dirname, "../../public/samples");
const bytes = (name: string) => {
  const b = fs.readFileSync(path.join(SAMPLES, name));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
};

test("registry: unique slugs, planned tools never published", () => {
  const slugs = AVAILABLE_TOOLS.map((t) => t.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  expect(AVAILABLE_TOOLS.length).toBe(52);
  for (const t of PLANNED_TOOLS) expect(SLUG_PAGES).not.toContain(t.slug);
  expect(new Set(SLUG_PAGES).size).toBe(SLUG_PAGES.length);
});

test("aliases point to published pages and never shadow one", () => {
  for (const r of ALIAS_REDIRECTS) {
    expect(SLUG_PAGES).toContain(r.destination.slice(1));
    expect(SLUG_PAGES).not.toContain(r.source.slice(1));
  }
});

test("presets use real settings of their base tool", () => {
  for (const p of PRESETS) {
    const base = getTool(p.base)!;
    for (const k of Object.keys(p.settings)) expect(base.settings.map((d) => d.key), `${p.slug}.${k}`).toContain(k);
  }
  expect(PRESETS.map((p) => p.slug)).toContain("compress-image-to-1mb");
});

test("hubs have at least three working tools", () => {
  for (const h of HUBS) expect(h.from.length + h.to.length + h.edit.length).toBeGreaterThanOrEqual(3);
});

test("shared settings are validated", () => {
  const t = getTool("resize-image")!;
  const ok = settingsFromQuery(t, new URLSearchParams("resize=dimensions&width=640&height=480&fit=stretch"));
  expect(ok).toMatchObject({ resize: "dimensions", width: 640, height: 480, fit: "stretch" });
  const bad = settingsFromQuery(t, new URLSearchParams("resize=evil&width=-5&height=abc&fit=<script>&quality=999&unknown=1"));
  expect(bad).toEqual({});
});

test("run labels name the operation", () => {
  expect(runLabel(getTool("jpg-to-png")!)).toBe("Convert to PNG");
  expect(runLabel(getTool("jpg-to-png")!, 3)).toBe("Convert 3 files to PNG");
  expect(runLabel(getTool("compress-image")!, 2)).toBe("Compress 2 images");
  expect(runLabel(getTool("mp4-to-wav")!)).toBe("Extract audio to WAV");
  expect(runLabel(getTool("pdf-to-jpg")!)).toBe("Convert PDF to JPG images");
  for (const t of AVAILABLE_TOOLS) expect(runLabel(t)).not.toBe("Convert");
});

test("search understands the phrases people type", () => {
  const top = (q: string) => searchTools(q)[0]?.slug;
  expect(top("JPEG to PNG")).toBe("jpg-to-png");
  expect(top("Make image smaller")).toBe("compress-image");
  expect(top("Combine PDFs")).toBe("merge-pdf");
  expect(top("Remove photo location information")).toBe("remove-image-metadata");
  expect(top("Extract audio from video")).toMatch(/^(mp4|webm|mov)-to-wav$/);
  expect(top("comprss imge")).toBe("compress-image");
  expect(searchShortcuts("Photo under 100KB")[0].href).toBe("/compress-image-to-100kb");
  expect(searchShortcuts("resize to 1920x1080")[0].href).toBe("/resize-image-to-1920x1080");
  expect(searchShortcuts("image under 150 kb")[0].href).toBe("/compress-image?targetKB=150");
  expect(searchShortcuts("compress to 1mb")[0].href).toBe("/compress-image-to-1mb");
});

test("archive entry names cannot escape or carry drive letters", () => {
  expect(safeEntryName("../../evil.txt")).toBe("evil.txt");
  expect(safeEntryName("/abs/path.txt")).toBe("abs/path.txt");
  expect(safeEntryName("C:/win/drive.txt")).toBe("win/drive.txt");
  expect(safeEntryName("a\\..\\b.txt")).toBe("a/b.txt");
  expect(safeEntryName("ok/\u0000bad.txt")).toBe("ok/bad.txt");
  expect(safeEntryName("..")).toBe("file");
});

test("audio headers: sample rates and missing sound tracks", () => {
  expect(sniffSampleRate(bytes("convero-sample-tone.mp3"))).toBe(44100);
  expect(sniffSampleRate(bytes("convero-sample-tone.flac"))).toBe(22050);
  expect(sniffSampleRate(bytes("convero-sample-tone.wav"))).toBe(22050);
  expect(sniffSampleRate(bytes("convero-sample-clip.webm"))).toBe(48000);
  expect(hasAudioTrack(bytes("convero-sample-clip.mp4"))).toBe(true);
  const silent = fs.readFileSync(path.join(__dirname, "../fixtures/silent-video.mp4"));
  expect(hasAudioTrack(silent.buffer.slice(silent.byteOffset, silent.byteOffset + silent.length) as ArrayBuffer)).toBe(false);
});
