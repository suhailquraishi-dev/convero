import { extensionOf, formatFromExtension } from "./formats";

export interface Detection {
  /** Format id from the registry, or null when unknown. */
  format: string | null;
  /** True when the file signature disagrees with its extension. */
  mismatch: boolean;
  /** Format implied by the extension alone. */
  extensionFormat: string | null;
}

function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

/** Reads the first bytes of a file and identifies it by signature. */
export function sniff(bytes: Uint8Array): string | null {
  const b = bytes;
  if (b.length < 4) return null;
  if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG") return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (ascii(b, 0, 4) === "GIF8") return "gif";
  if (ascii(b, 0, 2) === "BM") return "bmp";
  if (ascii(b, 0, 4) === "%PDF") return "pdf";
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return "ico";
  if ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a) || (b[0] === 0x4d && b[1] === 0x4d && b[3] === 0x2a)) return "tiff";
  if (ascii(b, 0, 4) === "RIFF") {
    const kind = ascii(b, 8, 4);
    if (kind === "WEBP") return "webp";
    if (kind === "WAVE") return "wav";
  }
  if (ascii(b, 0, 4) === "OggS") return "ogg";
  if (ascii(b, 0, 4) === "fLaC") return "flac";
  if (ascii(b, 0, 3) === "ID3") return "mp3";
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) {
    // MPEG audio frame sync. ADTS AAC uses layer bits 00.
    return (b[1] & 0x06) === 0 ? "aac" : "mp3";
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  if (ascii(b, 4, 4) === "ftyp") {
    const brand = ascii(b, 8, 4).toLowerCase();
    if (brand.startsWith("avif") || brand.startsWith("avis")) return "avif";
    if (["heic", "heix", "hevc", "mif1", "msf1", "heim", "heis"].includes(brand)) return "heic";
    if (brand.startsWith("m4a") || brand.startsWith("m4b")) return "m4a";
    if (brand.startsWith("qt")) return "mov";
    return "mp4";
  }
  if (b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5)) return "zip";
  if (b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf) return "7z";
  if (b[0] === 0 && b[1] === 1 && b[2] === 0 && b[3] === 0) return "ttf";
  if (ascii(b, 0, 4) === "OTTO") return "otf";
  if (ascii(b, 0, 4) === "wOFF") return "woff";
  if (ascii(b, 0, 4) === "wOF2") return "woff2";
  return null;
}

const ZIP_CONTAINERS = ["docx", "xlsx", "pptx", "epub"];
const TEXT_FORMATS = ["svg", "json", "csv", "txt"];

export async function detectFile(file: File): Promise<Detection> {
  const ext = extensionOf(file.name);
  const extensionFormat = formatFromExtension(ext);
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  let format = sniff(head);

  // Office files and e-books are ZIP containers; trust the extension there.
  if (format === "zip" && extensionFormat && ZIP_CONTAINERS.includes(extensionFormat)) {
    format = extensionFormat;
  }
  // MP4 family brands overlap; prefer the extension when it is in the family.
  if (format && ["mp4", "m4a", "mov"].includes(format) && extensionFormat && ["mp4", "m4a", "mov"].includes(extensionFormat)) {
    format = extensionFormat;
  }

  if (!format) {
    if (extensionFormat && TEXT_FORMATS.includes(extensionFormat)) {
      const text = (await file.slice(0, 512).text()).trimStart();
      if (extensionFormat === "svg") {
        format = /<svg[\s>]/i.test(text) || text.startsWith("<?xml") ? "svg" : null;
      } else {
        format = extensionFormat;
      }
    } else if (extensionFormat && ["aac"].includes(extensionFormat)) {
      format = extensionFormat;
    } else if (!extensionFormat) {
      const text = (await file.slice(0, 512).text()).trimStart();
      if (/^<svg[\s>]/i.test(text)) format = "svg";
      else if (text.startsWith("{") || text.startsWith("[")) format = "json";
    }
  }

  const mismatch = !!format && !!extensionFormat && format !== extensionFormat;
  return { format, mismatch, extensionFormat };
}
