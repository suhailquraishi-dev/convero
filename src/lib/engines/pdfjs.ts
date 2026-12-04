import type { Settings, Tool } from "../registry";
import { baseName, parsePageRanges, throwIfAborted, UserError } from "../utils";
import { encodeCanvas, makeCanvas } from "./image";
import type { Output, RunContext, RunResult } from "./types";

async function pdfjs() {
  const mod = await import("pdfjs-dist");
  if (!mod.GlobalWorkerOptions.workerSrc) {
    mod.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }
  return mod;
}

async function open(file: File) {
  const lib = await pdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const task = lib.getDocument({ data });
  try {
    return { doc: await task.promise, task };
  } catch (e) {
    task.destroy().catch(() => {});
    const name = e instanceof Error ? e.name : "";
    if (name === "PasswordException") throw new UserError(`"${file.name}" is password protected. Remove the password first, then try again.`);
    throw new UserError(`"${file.name}" could not be opened as a PDF. It may be damaged.`);
  }
}

export async function runPdfjs(tool: Tool, files: File[], s: Settings, ctx: RunContext): Promise<RunResult> {
  const file = files[0];
  const { doc, task } = await open(file);
  try {
    const pages = parsePageRanges(String(s.pages ?? ""), doc.numPages);

    if (tool.op === "text") {
      const parts: string[] = [];
      let chars = 0;
      for (let i = 0; i < pages.length; i++) {
        throwIfAborted(ctx.signal);
        const page = await doc.getPage(pages[i] + 1);
        const content = await page.getTextContent();
        let text = "";
        for (const item of content.items) {
          if ("str" in item) {
            text += item.str;
            if (item.hasEOL) text += "\n";
          }
        }
        chars += text.trim().length;
        parts.push(s.pageBreaks ? `--- Page ${pages[i] + 1} ---\n${text.trim()}` : text.trim());
        page.cleanup();
        ctx.onProgress((i + 1) / pages.length);
      }
      const blob = new Blob([parts.join("\n\n") + "\n"], { type: "text/plain;charset=utf-8" });
      return {
        outputs: [{ blob, name: `${baseName(file.name)}.txt`, format: "txt" }],
        note: chars === 0 ? "No text layer was found. This PDF is probably scanned; text recognition (OCR) is not available yet." : undefined,
      };
    }

    const format = String(s.format ?? tool.output) === "png" ? "png" : "jpg";
    const scale = (Number(s.dpi) || 150) / 72;
    const quality = Math.min(1, (Number(s.quality) || 90) / 100);
    if (pages.length > 500) throw new UserError("Select 500 pages or fewer at a time.");
    const outputs: Output[] = [];
    for (let i = 0; i < pages.length; i++) {
      throwIfAborted(ctx.signal);
      const page = await doc.getPage(pages[i] + 1);
      const viewport = page.getViewport({ scale });
      const { c, ctx: g } = makeCanvas(Math.floor(viewport.width), Math.floor(viewport.height));
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, c.width, c.height);
      await page.render({ canvas: c, canvasContext: g, viewport }).promise;
      const blob = await encodeCanvas(c, format, quality);
      c.width = c.height = 0;
      page.cleanup();
      outputs.push({ blob, name: `${baseName(file.name)}-page-${pages[i] + 1}.${format}`, format });
      ctx.onProgress((i + 1) / pages.length);
    }
    return { outputs };
  } finally {
    await task.destroy();
  }
}
