/**
 * Reads the sample rate stored in an audio file's header, so "Keep original" really keeps it.
 * Browsers decode audio at the decoding context's rate (often 48 kHz), not the file's own rate,
 * so the file's rate has to be read here. Returns null when the header is not recognised;
 * the caller then falls back to the browser's rate.
 */
const ADTS_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
const MP3_RATES: Record<number, number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

function find(b: Uint8Array, text: string, from = 0, to = b.length) {
  const codes = [...text].map((c) => c.charCodeAt(0));
  outer: for (let i = from; i <= Math.min(to, b.length) - codes.length; i++) {
    for (let j = 0; j < codes.length; j++) if (b[i + j] !== codes[j]) continue outer;
    return i;
  }
  return -1;
}

const valid = (r: number) => (r >= 3000 && r <= 384000 ? r : null);

export function sniffSampleRate(buf: ArrayBuffer): number | null {
  const b = new Uint8Array(buf);
  if (b.length < 16) return null;
  const v = new DataView(buf);
  const ascii = (o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

  // WAV: "fmt " chunk, sample rate at +12 from the chunk id.
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WAVE") {
    const fmt = find(b, "fmt ", 12, 4096);
    return fmt >= 0 && fmt + 16 <= b.length ? valid(v.getUint32(fmt + 12, true)) : null;
  }
  // FLAC: STREAMINFO follows "fLaC" and a 4-byte block header; the rate is 20 bits at offset 10 of the block.
  if (ascii(0, 4) === "fLaC" && b.length >= 21) {
    const o = 8 + 10;
    return valid((b[o] << 12) | (b[o + 1] << 4) | (b[o + 2] >> 4));
  }
  // Ogg: Vorbis identification header has the rate at +12 after "\x01vorbis". Opus always decodes at 48 kHz.
  if (ascii(0, 4) === "OggS") {
    const vorbis = find(b, "vorbis", 0, 512);
    if (vorbis > 0 && b[vorbis - 1] === 1) return valid(v.getUint32(vorbis + 6 + 4 + 1, true));
    if (find(b, "OpusHead", 0, 512) >= 0) return 48000;
    return null;
  }
  // MP4, M4A, MOV: the "mp4a" sample entry stores the rate as 16.16 fixed point 28 bytes after its type.
  if (ascii(4, 4) === "ftyp" || find(b, "moov", 0, 64) >= 0) {
    // The movie header can sit at the start or the end of the file.
    const span = 8 * 1024 * 1024;
    let entry = find(b, "mp4a", 0, span);
    if (entry < 0 && b.length > span) entry = find(b, "mp4a", b.length - span);
    return entry >= 0 && entry + 30 <= b.length ? valid(v.getUint16(entry + 28)) : null;
  }
  // WebM and Matroska: Opus always decodes at 48 kHz; other codecs are left to the browser.
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return find(b, "A_OPUS", 0, 64 * 1024) >= 0 ? 48000 : null;
  // Skip an ID3v2 tag before MP3 frames.
  let o = 0;
  if (ascii(0, 3) === "ID3" && b.length > 10) o = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  // ADTS (raw AAC) and MPEG audio (MP3): look for a frame sync near the start.
  for (let i = o; i < Math.min(b.length - 4, o + 64 * 1024); i++) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) continue;
    if ((b[i + 1] & 0xf6) === 0xf0) {
      const idx = (b[i + 2] >> 2) & 0x0f;
      if (idx < ADTS_RATES.length) return ADTS_RATES[idx];
      continue;
    }
    const version = (b[i + 1] >> 3) & 0x03;
    const layer = (b[i + 1] >> 1) & 0x03;
    const idx = (b[i + 2] >> 2) & 0x03;
    if (version !== 1 && layer !== 0 && idx !== 3 && MP3_RATES[version]) return MP3_RATES[version][idx];
  }
  return null;
}

/**
 * Whether a video container has an audio track: false only when the container is recognised and
 * clearly has none. Some browsers never settle decodeAudioData for a video without sound.
 */
export function hasAudioTrack(buf: ArrayBuffer): boolean {
  const b = new Uint8Array(buf);
  const span = 8 * 1024 * 1024;
  // MP4, MOV, M4A: a "soun" handler marks an audio track.
  if (b.length > 12 && String.fromCharCode(b[4], b[5], b[6], b[7]) === "ftyp") {
    return find(b, "soun", 0, span) >= 0 || find(b, "soun", Math.max(0, b.length - span)) >= 0;
  }
  // WebM and Matroska: a CodecID element (0x86) whose value starts with "A_".
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
    for (let i = 0; i < Math.min(b.length - 3, span); i++) {
      if (b[i] === 0x86 && b[i + 2] === 0x41 && b[i + 3] === 0x5f) return true;
    }
    return false;
  }
  return true;
}
