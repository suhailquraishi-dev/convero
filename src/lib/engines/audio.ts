import { sniffSampleRate } from "./audio-rate";
import type { Settings, Tool } from "../registry";
import { baseName, throwIfAborted, UserError } from "../utils";
import type { RunContext, RunResult } from "./types";

export function canDecodeAudio() {
  return typeof window !== "undefined" && ("AudioContext" in window || "webkitAudioContext" in window) && "OfflineAudioContext" in window;
}

/** Encodes an AudioBuffer as 16-bit PCM WAV. */
export function encodeWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const rate = buffer.sampleRate;
  const frames = buffer.length;
  const dataSize = frames * channels * 2;
  const out = new ArrayBuffer(44 + dataSize);
  const v = new DataView(out);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + dataSize, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, channels, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * channels * 2, true);
  v.setUint16(32, channels * 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, dataSize, true);
  const data = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c));
  let o = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const x = Math.max(-1, Math.min(1, data[c][i]));
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([out], { type: "audio/wav" });
}

export async function runAudio(tool: Tool, files: File[], s: Settings, ctx: RunContext): Promise<RunResult> {
  if (!canDecodeAudio()) throw new UserError("Your browser can't decode audio. Try a recent Chrome, Edge, Firefox or Safari.");
  const file = files[0];
  ctx.onProgress(null);
  const bytes = await file.arrayBuffer();
  throwIfAborted(ctx.signal);

  // Browsers resample while decoding, to the decoding context's rate. Decoding at the file's own
  // rate (read from its header) keeps "Keep original" true; unknown headers fall back to the browser's rate.
  const nativeRate = sniffSampleRate(bytes);
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  let ac: BaseAudioContext | null = null;
  let decoded: AudioBuffer;
  try {
    try {
      if (!nativeRate) throw new Error("unknown rate");
      ac = new OfflineAudioContext(1, 1, nativeRate);
      decoded = await ac.decodeAudioData(bytes.slice(0));
    } catch {
      ac = new Ctx();
      decoded = await ac.decodeAudioData(bytes);
    }
  } catch {
    throw new UserError(
      ctx.formats[0] && ["mp4", "mov", "webm"].includes(ctx.formats[0])
        ? "The audio track could not be decoded. The video may have no sound, or use a codec your browser can't read."
        : "This audio could not be decoded. It may be damaged, or use a codec your browser can't read.",
    );
  } finally {
    if (ac instanceof AudioContext) ac.close().catch(() => {});
  }
  throwIfAborted(ctx.signal);

  const duration = decoded.duration;
  const start = Math.max(0, Number(s.start) || 0);
  const endSetting = Number(s.end) || 0;
  const end = endSetting > 0 ? Math.min(endSetting, duration) : duration;
  if (start >= duration) throw new UserError(`Start time is past the end of the audio, which is ${duration.toFixed(1)} seconds long.`);
  if (end <= start) throw new UserError("End time must be after the start time.");

  const rate = s.sampleRate && s.sampleRate !== "keep" ? Number(s.sampleRate) : decoded.sampleRate;
  const channels = s.channels && s.channels !== "keep" ? Number(s.channels) : decoded.numberOfChannels;
  const length = Math.max(1, Math.round((end - start) * rate));
  if (length * channels > 2 ** 31 / 4) throw new UserError("This audio is too long to process in the browser. Trim it to a shorter section.");

  const offline = new OfflineAudioContext(channels, length, rate);
  const node = offline.createBufferSource();
  node.buffer = decoded;
  node.connect(offline.destination);
  node.start(0, start, end - start);
  const rendered = await offline.startRendering();
  throwIfAborted(ctx.signal);

  const trimmed = start > 0 || end < duration;
  const note = endSetting > duration ? `The audio is only ${duration.toFixed(1)} seconds long, so it was kept to the end.` : undefined;
  return {
    outputs: [{ blob: encodeWav(rendered), name: `${baseName(file.name)}${trimmed ? "-clip" : ""}.wav`, format: "wav" }],
    note,
  };
}
