/** Privacy rules for analytics events and error reports. Runs in Node. */
import { expect, test } from "@playwright/test";
import { safeProps } from "../../src/lib/analytics";
import { FORMATS } from "../../src/lib/formats";
import { ownFrames } from "../../src/lib/monitoring";
import { PRESETS } from "../../src/lib/landing";
import { AVAILABLE_TOOLS } from "../../src/lib/registry";

test("analytics: every real tool, engine, preset and format passes the allowlist", () => {
  for (const t of AVAILABLE_TOOLS) {
    expect(safeProps({ tool: t.slug, engine: t.engine })).toEqual({ tool: t.slug, engine: t.engine });
  }
  for (const f of Object.keys(FORMATS)) expect(safeProps({ format: f }).format, f).toBe(f);
  for (const p of PRESETS) expect(safeProps({ preset: p.slug }).preset, p.slug).toBe(p.slug);
});

test("analytics: file names, paths, text and unknown fields are dropped", () => {
  const props = {
    tool: "holiday photo.jpg",
    format: "../secret",
    engine: "Image Engine",
    preset: "x".repeat(60),
    count: 3.5,
    position: -1,
    queryLength: 12,
    sizeRange: "about 4 MB",
    fileName: "passport.pdf",
    title: "Quarterly report",
  } as unknown as Parameters<typeof safeProps>[0];
  expect(safeProps(props)).toEqual({ queryLength: 12 });
  expect(safeProps({ tool: "png-to-jpg", sizeRange: "1-10MB", count: 2 })).toEqual({ tool: "png-to-jpg", sizeRange: "1-10MB", count: 2 });
});

test("monitoring: only Convero's own stack frames are kept, without query strings", () => {
  const origin = "https://convero.online";
  const chrome = [
    "TypeError: Cannot read properties of undefined (reading 'holiday.jpg')",
    "    at runImage (https://convero.online/_next/static/chunks/abc.js?v=1:10:20)",
    "    at chrome-extension://abcdef/content.js:1:1",
    "    at https://pagead2.googlesyndication.com/pagead/show_ads_impl.js:5:6",
    "    at https://convero.online/_next/static/chunks/main.js:1:2",
  ].join("\n");
  const frames = ownFrames(chrome, origin);
  expect(frames).toEqual([
    { function: undefined, filename: "/_next/static/chunks/main.js", lineno: 1, colno: 2, in_app: true },
    { function: "runImage", filename: "/_next/static/chunks/abc.js", lineno: 10, colno: 20, in_app: true },
  ]);
  // The message line (which can quote file names) is never parsed into a frame.
  expect(JSON.stringify(frames)).not.toContain("holiday");

  const firefox = "runPdf@https://convero.online/_next/static/chunks/pdf.js:3:4\n@moz-extension://x/y.js:1:1";
  expect(ownFrames(firefox, origin)).toEqual([{ function: "runPdf", filename: "/_next/static/chunks/pdf.js", lineno: 3, colno: 4, in_app: true }]);
  expect(ownFrames("at https://evil.example/convero.online/x.js:1:1", origin)).toEqual([]);
});
