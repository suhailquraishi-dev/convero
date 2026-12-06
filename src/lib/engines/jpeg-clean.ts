/**
 * Removes metadata segments from a JPEG made by the browser's canvas encoder.
 *
 * Safari's encoder writes its own small EXIF block (pixel dimensions) and an empty Photoshop
 * block into every JPEG. They hold nothing from the original file, but a converter that
 * promises clean output should write none, so every JPEG Convero makes keeps only what is
 * needed to show it: the JFIF header (APP0), a colour profile (APP2 "ICC_PROFILE") and the
 * image data. EXIF and XMP (APP1), Photoshop/IPTC (APP13), other APPn blocks and comments go.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let i = 2;
  let removed = false;
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1];
    // Start of scan: the rest is image data, copied as is.
    if (marker === 0xda) break;
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    if (length < 2 || i + 2 + length > bytes.length) return bytes;
    const segment = bytes.subarray(i, i + 2 + length);
    const isApp = marker >= 0xe0 && marker <= 0xef;
    const keep = !isApp ? marker !== 0xfe : marker === 0xe0 || (marker === 0xe2 && isIcc(segment));
    if (keep) parts.push(segment);
    else removed = true;
    i += 2 + length;
  }
  if (!removed) return bytes;
  parts.push(bytes.subarray(i));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const ICC = [0x49, 0x43, 0x43, 0x5f, 0x50, 0x52, 0x4f, 0x46, 0x49, 0x4c, 0x45]; // "ICC_PROFILE"
function isIcc(segment: Uint8Array) {
  return ICC.every((c, k) => segment[4 + k] === c);
}
