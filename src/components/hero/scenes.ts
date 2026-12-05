import { getTool, type Tool } from "@/lib/registry";

/**
 * Scenarios for the homepage hero. Each one is a real operation: every input
 * goes through a named, available tool and comes out as that tool's output.
 * `validScenes()` drops anything the registry cannot do, so the hero can never
 * advertise a planned feature. Add scenarios here as engines ship.
 */
export interface HeroFile {
  format: string;
  /** Small caption under the file, such as an example size. */
  note?: string;
  /** Relative size, used to show compression. */
  scale?: number;
  /** Draw sheets behind it: a file made from several files. */
  stacked?: boolean;
}

export interface Scene {
  id: string;
  /** Verb shown under the mark. */
  verb: string;
  /** What happens, in plain words. Shown beside the verb from 440 px. */
  detail: string;
  /** Shorter detail for narrow screens. */
  short: string;
  /**
   * Tools doing the work. One tool: it handles every input. Several tools:
   * tools[i] turns inputs[i] into outputs[i].
   */
  tools: string[];
  inputs: HeroFile[];
  outputs: HeroFile[];
}

export const HERO_SCENES: Scene[] = [
  {
    id: "convert",
    verb: "Convert",
    detail: "PNG to JPG, MP3 to WAV, CSV to JSON",
    short: "Images, audio and data",
    tools: ["png-to-jpg", "mp3-to-wav", "csv-to-json"],
    inputs: [{ format: "png" }, { format: "mp3" }, { format: "csv" }],
    outputs: [{ format: "jpg" }, { format: "wav" }, { format: "json" }],
  },
  {
    id: "compress",
    verb: "Compress",
    detail: "Example: a 2.4 MB photo to 640 KB",
    short: "Example sizes",
    tools: ["compress-image"],
    inputs: [{ format: "jpg", note: "2.4 MB", scale: 1.14 }],
    outputs: [{ format: "jpg", note: "640 KB", scale: 0.86 }],
  },
  {
    id: "merge",
    verb: "Merge",
    detail: "Three PDFs into one document",
    short: "Three PDFs into one",
    tools: ["merge-pdf"],
    inputs: [{ format: "pdf" }, { format: "pdf" }, { format: "pdf" }],
    outputs: [{ format: "pdf", stacked: true }],
  },
  {
    id: "zip",
    verb: "Bundle",
    detail: "Any files into one ZIP archive",
    short: "Files into one ZIP",
    tools: ["create-zip"],
    inputs: [{ format: "png" }, { format: "pdf" }, { format: "wav" }],
    outputs: [{ format: "zip", stacked: true }],
  },
];

/** More scenarios the system can play; swap them in to rotate the story. */
export const EXTRA_SCENES: Scene[] = [
  {
    id: "pdf-pages",
    verb: "Convert",
    detail: "PDF pages to JPG images",
    short: "PDF pages to images",
    tools: ["pdf-to-jpg"],
    inputs: [{ format: "pdf", stacked: true }],
    outputs: [{ format: "jpg" }, { format: "jpg" }, { format: "jpg" }],
  },
  {
    id: "extract",
    verb: "Extract",
    detail: "Unpack a ZIP in your browser",
    short: "Unpack a ZIP",
    tools: ["extract-zip"],
    inputs: [{ format: "zip", stacked: true }],
    outputs: [{ format: "png" }, { format: "pdf" }, { format: "csv" }],
  },
];

function live(slug: string): Tool | undefined {
  const t = getTool(slug);
  return t?.status === "available" ? t : undefined;
}

function accepts(t: Tool, f: string) {
  return t.inputs.includes("any") || t.inputs.includes(f);
}

function produces(t: Tool, input: string, output: string) {
  if (t.output === "same") return input === output;
  // "any" outputs (ZIP extraction) can be any of the files inside.
  return t.output === "any" || t.output === output;
}

export function validScenes(scenes: Scene[] = HERO_SCENES): Scene[] {
  return scenes.filter((s) => {
    const tools = s.tools.map(live);
    if (tools.some((t) => !t) || !s.inputs.length || !s.outputs.length) return false;
    if (tools.length > 1) {
      return s.inputs.length === tools.length && s.outputs.length === tools.length && s.inputs.every((f, i) => accepts(tools[i]!, f.format) && produces(tools[i]!, f.format, s.outputs[i].format));
    }
    const t = tools[0]!;
    return s.inputs.every((f) => accepts(t, f.format)) && s.outputs.every((o) => produces(t, s.inputs[0].format, o.format));
  });
}
