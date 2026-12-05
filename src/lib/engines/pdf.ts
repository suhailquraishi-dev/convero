import type { PDFDocument as PDFDocumentType } from "pdf-lib";
import type { Settings, Tool } from "../registry";
import { baseName, parsePageRanges, parseRangeGroups, safeFileName, throwIfAborted, UserError } from "../utils";
import { imageForPdf } from "./image";
import type { Output, RunContext, RunResult } from "./types";

async function lib() {
  return import("pdf-lib");
}

/** Load pdf-lib ahead of use (offline support). */
export async function warmPdf() {
  await lib();
}

async function load(file: File): Promise<PDFDocumentType> {
  const { PDFDocument } = await lib();
  const bytes = await file.arrayBuffer();
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/encrypt/i.test(msg)) throw new UserError(`"${file.name}" is password protected. Remove the password first, then try again.`);
    throw new UserError(`"${file.name}" could not be opened as a PDF. It may be damaged.`);
  }
}

async function save(doc: PDFDocumentType, name: string): Promise<Output> {
  const bytes = await doc.save({ useObjectStreams: true });
  return { blob: new Blob([bytes as BlobPart], { type: "application/pdf" }), name, format: "pdf" };
}

async function subset(src: PDFDocumentType, indexes: number[]) {
  const { PDFDocument } = await lib();
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indexes);
  pages.forEach((p) => out.addPage(p));
  return out;
}

const PAGE_SIZES: Record<string, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

export async function runPdf(tool: Tool, files: File[], s: Settings, ctx: RunContext): Promise<RunResult> {
  const { degrees, PDFDocument } = await lib();
  const { signal, onProgress } = ctx;

  switch (tool.op) {
    case "merge": {
      if (files.length < 2) throw new UserError("Add at least two PDFs to merge.");
      const out = await PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        throwIfAborted(signal);
        const src = await load(files[i]);
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
        onProgress((i + 1) / files.length);
      }
      return { outputs: [await save(out, `${safeFileName(String(s.name), "merged")}.pdf`)] };
    }

    case "split": {
      const file = files[0];
      const src = await load(file);
      const count = src.getPageCount();
      let groups: number[][];
      if (s.split === "ranges") groups = parseRangeGroups(String(s.ranges), count);
      else if (s.split === "every") {
        const n = Math.max(1, Number(s.every) || 1);
        groups = [];
        for (let i = 0; i < count; i += n) groups.push(Array.from({ length: Math.min(n, count - i) }, (_, k) => i + k));
      } else groups = Array.from({ length: count }, (_, i) => [i]);
      if (groups.length > 1000) throw new UserError("That would create more than 1,000 files. Use larger ranges.");
      const outputs: Output[] = [];
      for (let g = 0; g < groups.length; g++) {
        throwIfAborted(signal);
        const pages = groups[g];
        const label = pages.length === 1 ? `page-${pages[0] + 1}` : `pages-${pages[0] + 1}-${pages[pages.length - 1] + 1}`;
        outputs.push(await save(await subset(src, pages), `${baseName(file.name)}-${label}.pdf`));
        onProgress((g + 1) / groups.length);
      }
      return { outputs };
    }

    case "rotate": {
      const file = files[0];
      const doc = await load(file);
      const pages = doc.getPages();
      const selected = parsePageRanges(String(s.pages ?? ""), pages.length);
      const angle = Number(s.angle) || 90;
      for (const i of new Set(selected)) {
        const p = pages[i];
        p.setRotation(degrees((p.getRotation().angle + angle) % 360));
      }
      return { outputs: [await save(doc, `${baseName(file.name)}-rotated.pdf`)] };
    }

    case "extract": {
      const file = files[0];
      const src = await load(file);
      const selected = parsePageRanges(String(s.pages ?? ""), src.getPageCount());
      return { outputs: [await save(await subset(src, selected), `${baseName(file.name)}-extract.pdf`)] };
    }

    case "delete": {
      const file = files[0];
      const src = await load(file);
      const count = src.getPageCount();
      const remove = new Set(parsePageRanges(String(s.pages ?? ""), count));
      const keep = src.getPageIndices().filter((i) => !remove.has(i));
      if (!keep.length) throw new UserError("That would delete every page. Leave at least one.");
      return { outputs: [await save(await subset(src, keep), `${baseName(file.name)}-edited.pdf`)] };
    }

    case "images": {
      const out = await PDFDocument.create();
      const margin = Number(s.margin) || 0;
      for (let i = 0; i < files.length; i++) {
        throwIfAborted(signal);
        const img = await imageForPdf(files[i], ctx.formats[i], signal);
        const embedded = img.kind === "png" ? await out.embedPng(img.bytes) : await out.embedJpg(img.bytes);
        let pw: number;
        let ph: number;
        if (s.pageSize === "fit" || !PAGE_SIZES[String(s.pageSize)]) {
          // 96 DPI pixels to PDF points, so images print at a sensible size.
          pw = img.w * 0.75 + margin * 2;
          ph = img.h * 0.75 + margin * 2;
        } else {
          [pw, ph] = PAGE_SIZES[String(s.pageSize)];
          const landscape = s.orientation === "landscape" || (s.orientation === "auto" && img.w > img.h);
          if (landscape) [pw, ph] = [ph, pw];
        }
        const page = out.addPage([pw, ph]);
        const bw = pw - margin * 2;
        const bh = ph - margin * 2;
        const k = Math.min(bw / img.w, bh / img.h);
        const dw = img.w * k;
        const dh = img.h * k;
        page.drawImage(embedded, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
        onProgress((i + 1) / files.length);
      }
      return { outputs: [await save(out, `${safeFileName(String(s.name), "images")}.pdf`)] };
    }
  }
  throw new UserError("This PDF operation is not available.");
}
