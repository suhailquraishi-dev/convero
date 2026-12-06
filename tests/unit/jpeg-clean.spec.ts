import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { stripJpegMetadata } from "../../src/lib/engines/jpeg-clean";

const seg = (marker: number, body: number[] | string) => {
  const b = typeof body === "string" ? [...Buffer.from(body, "latin1")] : body;
  const len = b.length + 2;
  return [0xff, marker, len >> 8, len & 0xff, ...b];
};
const SOI = [0xff, 0xd8];
const SCAN = [0xff, 0xda, 0x00, 0x04, 0x01, 0x02, 0xaa, 0xbb, 0xff, 0xd9];

test("removes EXIF, XMP, Photoshop blocks and comments; keeps JFIF, colour profile and image data", () => {
  const jfif = seg(0xe0, "JFIF\0\x01\x01");
  const icc = seg(0xe2, "ICC_PROFILE\0\x01\x01data");
  const dqt = seg(0xdb, [0, 1, 2, 3]);
  const input = new Uint8Array([
    ...SOI,
    ...jfif,
    ...seg(0xe1, "Exif\0\0MM GPS 51.5N"),
    ...seg(0xe1, "http://ns.adobe.com/xap/1.0/\0<x/>"),
    ...icc,
    ...seg(0xe2, "MPF\0other"),
    ...seg(0xed, "Photoshop 3.0\0"),
    ...seg(0xfe, "a comment"),
    ...dqt,
    ...SCAN,
  ]);
  const out = Buffer.from(stripJpegMetadata(input));
  expect([...out]).toEqual([...SOI, ...jfif, ...icc, ...dqt, ...SCAN]);
  for (const s of ["Exif", "adobe", "MPF", "Photoshop", "comment", "GPS"]) expect(out.includes(Buffer.from(s))).toBe(false);
});

test("returns the same bytes when there is nothing to remove, or the file is not a JPEG", () => {
  const clean = new Uint8Array([...SOI, ...seg(0xe0, "JFIF\0"), ...SCAN]);
  expect(stripJpegMetadata(clean)).toBe(clean);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]);
  expect(stripJpegMetadata(png)).toBe(png);
  const truncated = new Uint8Array([...SOI, 0xff, 0xe1, 0x00, 0x40, 0x45]);
  expect(stripJpegMetadata(truncated)).toBe(truncated);
});

test("a real photo with EXIF comes out without it and still starts and ends as a JPEG", () => {
  const input = new Uint8Array(fs.readFileSync(path.join(__dirname, "../fixtures/with-exif.jpg")));
  const out = Buffer.from(stripJpegMetadata(input));
  expect(out.includes(Buffer.from("Exif"))).toBe(false);
  expect([out[0], out[1]]).toEqual([0xff, 0xd8]);
  expect([out[out.length - 2], out[out.length - 1]]).toEqual([0xff, 0xd9]);
});
