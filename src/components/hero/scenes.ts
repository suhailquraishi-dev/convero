import { getTool } from "@/lib/registry";
import type { Content } from "./FileObject";

/**
 * Scenes for the homepage hero. Each one demonstrates a real, available tool:
 * the file passes through the Convero engine and comes out as that tool's
 * actual output. `validScenes()` drops any scene the registry cannot do.
 *
 * `kind` picks the choreography before the engine:
 *   convert      one file, same contents, new format
 *   merge        two documents align into one stack first
 *   trim         a selection appears and the cut parts dim first
 *   restructure  one file, same data, new structure
 */
export interface SceneFile {
  format: string;
  content?: Content;
  stacked?: boolean;
}

export interface Scene {
  id: string;
  tool: string;
  kind: "convert" | "merge" | "trim" | "restructure";
  title: string;
  description: string;
  input: SceneFile;
  output: SceneFile;
}

export const HERO_SCENES: Scene[] = [
  {
    id: "image",
    tool: "png-to-jpg",
    kind: "convert",
    title: "PNG to JPG",
    description: "Transparent areas get a background",
    input: { format: "png", content: "image-alpha" },
    output: { format: "jpg", content: "image-filled" },
  },
  {
    id: "audio",
    tool: "mp3-to-wav",
    kind: "convert",
    title: "MP3 to WAV",
    description: "Same sound, uncompressed",
    input: { format: "mp3", content: "audio" },
    output: { format: "wav", content: "audio-full" },
  },
  {
    id: "pdf",
    tool: "pdf-to-png",
    kind: "convert",
    title: "PDF to PNG",
    description: "Each page becomes an image",
    input: { format: "pdf" },
    output: { format: "png", content: "pages" },
  },
  {
    id: "data",
    tool: "csv-to-json",
    kind: "restructure",
    title: "CSV to JSON",
    description: "Same data, new structure",
    input: { format: "csv" },
    output: { format: "json" },
  },
];

/** Also supported by the component, for other pages or a longer loop. */
export const EXTRA_SCENES: Scene[] = [
  {
    id: "merge",
    tool: "merge-pdf",
    kind: "merge",
    title: "Merge PDF",
    description: "Two documents become one",
    input: { format: "pdf" },
    output: { format: "pdf", stacked: true },
  },
  {
    id: "trim",
    tool: "trim-audio",
    kind: "trim",
    title: "Trim audio",
    description: "Keep the part you need, saved as WAV",
    input: { format: "mp3", content: "audio-select" },
    output: { format: "wav", content: "audio-trimmed" },
  },
];

/** Every scene must be a real, available tool that takes the input and gives the output. */
export function validScenes(scenes: Scene[] = HERO_SCENES): Scene[] {
  return scenes.filter((s) => {
    const t = getTool(s.tool);
    if (!t || t.status !== "available") return false;
    const takes = t.inputs.includes("any") || t.inputs.includes(s.input.format);
    const gives = t.output === "same" ? s.output.format === s.input.format : t.output === "any" || t.output === s.output.format;
    return takes && gives;
  });
}
