/**
 * Small original sample files in public/samples, made for Convero. They load only when someone
 * presses "Try with a sample file", and their names start with "convero-sample" so they are never
 * mistaken for the visitor's own files.
 */
import type { Tool } from "./registry";

const SAMPLE: Record<string, string> = {
  jpg: "convero-sample-photo.jpg",
  png: "convero-sample-graphic.png",
  webp: "convero-sample-graphic.webp",
  avif: "convero-sample-graphic.avif",
  bmp: "convero-sample-graphic.bmp",
  gif: "convero-sample-animation.gif",
  svg: "convero-sample-logo.svg",
  ico: "convero-sample-icon.ico",
  pdf: "convero-sample-document-1.pdf",
  mp3: "convero-sample-tone.mp3",
  ogg: "convero-sample-tone.ogg",
  flac: "convero-sample-tone.flac",
  m4a: "convero-sample-tone.m4a",
  aac: "convero-sample-tone.aac",
  wav: "convero-sample-tone.wav",
  mp4: "convero-sample-clip.mp4",
  webm: "convero-sample-clip.webm",
  mov: "convero-sample-clip.mov",
  csv: "convero-sample-data.csv",
  json: "convero-sample-data.json",
  zip: "convero-sample-archive.zip",
};

/** The sample files to load for a tool: two for tools that combine files, one otherwise. */
export function samplesFor(tool: Tool): string[] {
  if (tool.inputs.includes("any")) return [SAMPLE.jpg, SAMPLE.csv];
  if (tool.mode === "combine") {
    if (tool.inputs.includes("pdf")) return [SAMPLE.pdf, "convero-sample-document-2.pdf"];
    return [SAMPLE.jpg, SAMPLE.png];
  }
  const f = tool.inputs.find((x) => SAMPLE[x]);
  return f ? [SAMPLE[f]] : [];
}

export async function loadSamples(names: string[]): Promise<File[]> {
  return Promise.all(
    names.map(async (n) => {
      const res = await fetch(`/samples/${n}`);
      if (!res.ok) throw new Error("Sample not available");
      const blob = await res.blob();
      return new File([blob], n, { type: blob.type });
    }),
  );
}
