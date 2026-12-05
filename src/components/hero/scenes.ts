import { getTool } from "@/lib/registry";

/**
 * One beat of the hero animation: files go into the Convero mark and come out
 * changed. Every scene names the real tool that does the work, and scenes whose
 * tool is not available are dropped, so the animation can never advertise a
 * conversion the product cannot do. Add a scene here when a new engine ships.
 */
export interface Scene {
  tool: string;
  /** Short verb shown under the mark while the scene runs. */
  label: string;
  inputs: string[];
  outputs: string[];
  /** Visual treatment of the outputs. */
  effect?: "shrink";
}

export const HERO_SCENES: Scene[] = [
  { tool: "png-to-jpg", label: "Convert", inputs: ["png", "svg", "jpg"], outputs: ["jpg", "png", "webp"] },
  { tool: "merge-pdf", label: "Merge", inputs: ["pdf", "pdf"], outputs: ["pdf"] },
  { tool: "compress-image", label: "Compress", inputs: ["jpg"], outputs: ["jpg"], effect: "shrink" },
  { tool: "mp3-to-wav", label: "Convert", inputs: ["mp3", "csv"], outputs: ["wav", "json"] },
];

/** More beats the system can play; swap them in as the mix of tools grows. */
export const EXTRA_SCENES: Scene[] = [
  { tool: "images-to-pdf", label: "Combine", inputs: ["png", "jpg", "webp"], outputs: ["pdf"] },
  { tool: "extract-zip", label: "Extract", inputs: ["zip"], outputs: ["png", "pdf", "txt"] },
  { tool: "pdf-to-jpg", label: "Convert", inputs: ["pdf"], outputs: ["jpg", "jpg"] },
];

/**
 * Scenes that mix several conversions (the first and fourth) are checked pair
 * by pair: each input to output pair must be a real, available tool.
 */
const PAIR_CHECK: Record<string, [string, string][]> = {
  "png-to-jpg": [
    ["png", "jpg"],
    ["svg", "png"],
    ["jpg", "webp"],
  ],
  "mp3-to-wav": [
    ["mp3", "wav"],
    ["csv", "json"],
  ],
};

function available(slug: string) {
  return getTool(slug)?.status === "available";
}

function pairTool(from: string, to: string) {
  return available(`${from}-to-${to}`);
}

export function validScenes(scenes: Scene[] = HERO_SCENES): Scene[] {
  return scenes.filter((s) => {
    if (!available(s.tool)) return false;
    const pairs = PAIR_CHECK[s.tool];
    if (pairs) return pairs.every(([a, b]) => pairTool(a, b));
    const t = getTool(s.tool)!;
    const inputsOk = s.inputs.every((f) => t.inputs.includes(f) || t.inputs.includes("any"));
    const outputsOk = t.output === "any" || t.output === "same" || s.outputs.every((f) => f === t.output);
    return inputsOk && outputsOk;
  });
}
