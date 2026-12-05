import type { Metadata } from "next";
import { HeroConversionAnimation } from "@/components/hero/HeroConversionAnimation";
import type { Scene } from "@/components/hero/scenes";
import { FileIcon } from "@/components/FileIcon";

export const metadata: Metadata = { title: "Motion lab", robots: { index: false } };

const B: Scene[] = [
  { tool: "png-to-jpg", label: "PNG to JPG", inputs: ["png"], outputs: ["jpg"] },
  { tool: "pdf-to-jpg", label: "PDF to JPG", inputs: ["pdf"], outputs: ["jpg"] },
  { tool: "mp3-to-wav", label: "MP3 to WAV", inputs: ["mp3"], outputs: ["wav"] },
  { tool: "csv-to-json", label: "CSV to JSON", inputs: ["csv"], outputs: ["json"] },
];
const C: Scene[] = [
  { tool: "png-to-jpg", label: "Convert", inputs: ["png", "svg", "jpg"], outputs: ["jpg", "png", "webp"] },
  { tool: "merge-pdf", label: "Merge", inputs: ["pdf", "pdf", "pdf"], outputs: ["pdf"] },
  { tool: "extract-zip", label: "Extract", inputs: ["zip"], outputs: ["png", "pdf", "txt"] },
];

export default function Lab() {
  const formats = ["png", "jpg", "webp", "svg", "gif", "pdf", "mp3", "wav", "flac", "mp4", "docx", "json", "csv", "zip", "ttf"];
  return (
    <main className="container-page space-y-14 py-12">
      {[
        ["A. Mixed stream: many file types and operations", undefined],
        ["B. One file at a time, labelled pair", B],
        ["C. Batches only: convert, merge, extract", C],
      ].map(([title, scenes]) => (
        <section key={title as string} data-variant={title as string}>
          <h2 className="mb-4 text-h3">{title as string}</h2>
          <HeroConversionAnimation scenes={scenes as Scene[] | undefined} />
        </section>
      ))}
      <section>
        <h2 className="mb-4 text-h3">File icons</h2>
        {[24, 32, 48, 72].map((s) => (
          <div key={s} className="mb-4 flex flex-wrap items-end gap-4">
            {formats.map((f) => (
              <FileIcon key={f} format={f} size={s} />
            ))}
          </div>
        ))}
      </section>
    </main>
  );
}
