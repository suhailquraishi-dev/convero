/** Low-memory handling (src/lib/device.ts): a heads-up on 2 GB devices, nothing when memory is unknown. */
import { expect, test } from "@playwright/test";
import { lowMemoryDevice, memoryWarning, previewLimitBytes } from "../../src/lib/device";
import type { Tool } from "../../src/lib/registry";

const MB = 1024 * 1024;
const tool = { maxSizeMB: 200 } as Tool;
const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
function withMemory(gb: number | undefined) {
  Object.defineProperty(globalThis, "navigator", { value: gb === undefined ? {} : { deviceMemory: gb }, configurable: true });
}
test.afterEach(() => {
  if (original) Object.defineProperty(globalThis, "navigator", original);
});

test("unknown memory (Safari, Firefox) is never treated as low", () => {
  withMemory(undefined);
  expect(lowMemoryDevice()).toBe(false);
  expect(memoryWarning(tool, 150 * MB)).toBeNull();
  expect(previewLimitBytes()).toBe(40 * MB);
});

test("a 2 GB device is warned about large files only", () => {
  withMemory(2);
  expect(lowMemoryDevice()).toBe(true);
  expect(previewLimitBytes()).toBe(12 * MB);
  expect(memoryWarning(tool, 10 * MB)).toBeNull();
  expect(memoryWarning(tool, 49 * MB)).toBeNull();
  expect(memoryWarning(tool, 60 * MB)).toMatch(/little memory/);
  expect(memoryWarning({ maxSizeMB: 40 } as Tool, 21 * MB)).toMatch(/little memory/);
  expect(memoryWarning(undefined, 500 * MB)).toBeNull();
});

test("4 GB and more: no warning", () => {
  withMemory(4);
  expect(lowMemoryDevice()).toBe(false);
  expect(memoryWarning(tool, 150 * MB)).toBeNull();
});
