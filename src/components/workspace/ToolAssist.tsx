"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { Settings, Tool } from "@/lib/registry";
import { cn, parsePageRanges } from "@/lib/utils";
import { Button } from "../ui/button";

type Change = (key: string, value: Settings[string]) => void;

/**
 * Visual helpers shown above a tool's options: page thumbnails for PDF page
 * tools, a waveform for trimming, presets for resizing. Each one reads the
 * first suitable file and writes back to the same settings as the fields.
 */
export function ToolAssist({ tool, file, preview, values, onChange }: { tool: Tool; file?: File; preview?: string; values: Settings; onChange: Change }) {
  if (!file) return null;
  if (tool.inputs.includes("pdf") && tool.settings.some((d) => d.key === "pages")) return <PdfPages key={file.name + file.size} file={file} tool={tool} values={values} onChange={onChange} />;
  if (tool.slug === "trim-audio") return <AudioTrim key={file.name + file.size} file={file} values={values} onChange={onChange} />;
  if (tool.slug === "crop-image" && preview) return <CropPreview preview={preview} values={values} onChange={onChange} />;
  if (tool.settings.some((d) => d.key === "resize") && preview && values.resize === "dimensions") return <ResizePresets preview={preview} values={values} onChange={onChange} />;
  return null;
}

/* --------------------------------- PDF ---------------------------------- */

function toRanges(pages: number[]) {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i++;
    parts.push(start === sorted[i] ? `${start + 1}` : `${start + 1}-${sorted[i] + 1}`);
  }
  return parts.join(", ");
}

function PdfPages({ file, tool, values, onChange }: { file: File; tool: Tool; values: Settings; onChange: Change }) {
  const [count, setCount] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Record<number, { url: string; rotation: number }>>({});
  const [error, setError] = useState<string | null>(null);
  const urls = useRef<string[]>([]);

  useEffect(() => {
    const ctrl = new AbortController();
    import("@/lib/engines/pdfjs")
      .then(({ renderThumbnails }) =>
        renderThumbnails(
          file,
          112,
          setCount,
          (i, url, rotation) => {
            urls.current.push(url);
            setThumbs((t) => ({ ...t, [i]: { url, rotation } }));
          },
          ctrl.signal,
        ),
      )
      .catch((e) => setError(e instanceof Error ? e.message : "Page previews are not available for this file."));
    return () => {
      ctrl.abort();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      urls.current = [];
    };
  }, [file]);

  const text = String(values.pages ?? "");
  const selected = useMemo(() => {
    if (!count) return new Set<number>();
    try {
      return new Set(parsePageRanges(text, count));
    } catch {
      return new Set<number>();
    }
  }, [text, count]);
  const all = !text.trim();
  const verb = tool.slug === "delete-pdf-pages" ? "remove" : tool.slug === "rotate-pdf" ? "rotate" : "include";
  const angle = tool.slug === "rotate-pdf" ? Number(values.angle) || 0 : 0;

  const toggle = (i: number) => {
    if (!count) return;
    const next = new Set(all ? [] : selected);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    onChange("pages", next.size === 0 || next.size === count ? "" : toRanges([...next]));
  };

  if (error) return <p className="mb-4 text-meta text-fg-3">{error}</p>;
  return (
    <div className="mb-5">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="tabular text-sm text-fg-2">
          {count == null ? "Reading pages…" : all ? `All ${count} pages` : `${selected.size} of ${count} pages`}
          <span className="text-fg-3"> · click pages to {verb} only those</span>
        </p>
        {!all && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => onChange("pages", "")}>
            <RotateCcw size={14} aria-hidden="true" /> All pages
          </Button>
        )}
      </div>
      {count != null && (
        <ul className="grid max-h-[340px] grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2 overflow-y-auto rounded-lg border border-line bg-sunken p-2" aria-label="Page thumbnails">
          {Array.from({ length: Math.min(count, 300) }, (_, i) => {
            const on = !all && selected.has(i);
            const th = thumbs[i];
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`Page ${i + 1}`}
                  onClick={() => toggle(i)}
                  className={cn(
                    "group relative flex w-full flex-col items-center gap-1 rounded-md border bg-surface p-1.5 transition-colors duration-[120ms]",
                    on ? "border-brand ring-2 ring-brand/25" : "border-line hover:border-line-strong",
                  )}
                >
                  <span className="grid aspect-[3/4] w-full place-items-center overflow-hidden">
                    {th ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={th.url}
                        alt=""
                        className={cn("max-h-full max-w-full border border-line object-contain transition-transform duration-200", on && verb === "remove" && "opacity-30")}
                        style={angle && (all || on) ? { transform: `rotate(${angle}deg)` } : undefined}
                      />
                    ) : (
                      <span className="size-full animate-pulse rounded-sm bg-sunken" />
                    )}
                  </span>
                  <span className={cn("tabular text-meta", on ? "font-semibold text-brand" : "text-fg-2")}>{i + 1}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {count != null && count > 300 && <p className="mt-1 text-meta text-fg-3">Showing the first 300 pages. Type ranges below for the rest.</p>}
    </div>
  );
}

/* -------------------------------- Audio --------------------------------- */

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${m}:${sec.toFixed(1).padStart(4, "0")}`;
}

function AudioTrim({ file, values, onChange }: { file: File; values: Settings; onChange: Change }) {
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const valuesRef = useRef(values);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    valuesRef.current = values;
    onChangeRef.current = onChange;
  });
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ac = new Ctx();
        const buf = await ac.decodeAudioData(await file.arrayBuffer());
        ac.close();
        const data = buf.getChannelData(0);
        const bars = 160;
        const size = Math.floor(data.length / bars) || 1;
        const out: number[] = [];
        for (let b = 0; b < bars; b++) {
          let max = 0;
          for (let i = b * size; i < Math.min(data.length, (b + 1) * size); i += 16) max = Math.max(max, Math.abs(data[i]));
          out.push(max);
        }
        const top = Math.max(...out, 0.01);
        if (live) {
          setPeaks(out.map((v) => v / top));
          setDuration(buf.duration);
          // Keep the typed end time honest: clamp a default that runs past the file.
          const endNow = Number(valuesRef.current.end) || 0;
          if (endNow > buf.duration) onChangeRef.current("end", Math.round(buf.duration * 10) / 10);
        }
      } catch {
        if (live) setError("This browser can't decode the audio for a preview. You can still type start and end times.");
      }
    })();
    return () => {
      live = false;
    };
  }, [file]);

  const start = Math.min(Number(values.start) || 0, duration);
  const endRaw = Number(values.end) || 0;
  const end = endRaw <= 0 || endRaw > duration ? duration : endRaw;
  const pct = (t: number) => (duration ? (t / duration) * 100 : 0);

  // Stop playback at the end of the selection.
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const tick = () => {
      setTime(a.currentTime);
      if (a.currentTime >= end) {
        a.pause();
        setPlaying(false);
      }
    };
    a.addEventListener("timeupdate", tick);
    return () => a.removeEventListener("timeupdate", tick);
  }, [end]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      if (a.currentTime < start || a.currentTime >= end) a.currentTime = start;
      a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const round = (v: number) => Math.round(v * 10) / 10;

  if (error) return <p className="mb-4 text-meta text-fg-3">{error}</p>;
  return (
    <div className="mb-5">
      <audio ref={audioRef} src={url} preload="auto" onEnded={() => setPlaying(false)} />
      <div className="flex items-center gap-3">
        <Button variant="secondary" size="icon" onClick={toggle} disabled={!peaks} aria-label={playing ? "Pause" : "Play selection"}>
          {playing ? <Pause size={20} /> : <Play size={20} />}
        </Button>
        <div className="relative h-16 flex-1 overflow-hidden rounded-md border border-line bg-sunken">
          {peaks ? (
            <svg viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
              {peaks.map((p, i) => {
                const inside = (i / peaks.length) * 100 >= pct(start) && (i / peaks.length) * 100 <= pct(end);
                const h = Math.max(2, p * 90);
                return <rect key={i} x={i + 0.15} width={0.7} y={50 - h / 2} height={h} fill={inside ? "#111111" : "#c4c4ca"} />;
              })}
            </svg>
          ) : (
            <span className="absolute inset-0 grid place-items-center text-meta text-fg-3">Reading audio…</span>
          )}
          {peaks && (
            <>
              <span className="pointer-events-none absolute inset-y-0 border-l-2 border-brand" style={{ left: `${pct(start)}%` }} aria-hidden="true" />
              <span className="pointer-events-none absolute inset-y-0 border-l-2 border-brand" style={{ left: `calc(${pct(end)}% - 2px)` }} aria-hidden="true" />
              {playing && <span className="pointer-events-none absolute inset-y-0 border-l border-fg/60" style={{ left: `${pct(time)}%` }} aria-hidden="true" />}
            </>
          )}
        </div>
      </div>
      {peaks && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 sm:pl-14">
          <label className="block">
            <span className="tabular mb-1 flex justify-between text-meta text-fg-2">
              <span>Start</span>
              <span>{fmtTime(start)}</span>
            </span>
            <input type="range" min={0} max={duration} step={0.1} value={start} onChange={(e) => onChange("start", round(Math.min(Number(e.target.value), end - 0.1)))} className="w-full accent-[var(--color-brand)]" aria-label="Start of selection" />
          </label>
          <label className="block">
            <span className="tabular mb-1 flex justify-between text-meta text-fg-2">
              <span>End</span>
              <span>{fmtTime(end)}</span>
            </span>
            <input type="range" min={0} max={duration} step={0.1} value={end} onChange={(e) => onChange("end", round(Math.max(Number(e.target.value), start + 0.1)))} className="w-full accent-[var(--color-brand)]" aria-label="End of selection" />
          </label>
          <p className="tabular text-meta text-fg-3 sm:col-span-2">
            Clip length {fmtTime(Math.max(0, end - start))} of {fmtTime(duration)}
          </p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------- Resize -------------------------------- */

const PRESETS = [
  { label: "Full HD", w: 1920, h: 1080 },
  { label: "HD", w: 1280, h: 720 },
  { label: "Square", w: 1080, h: 1080 },
  { label: "Story", w: 1080, h: 1920 },
  { label: "Thumbnail", w: 320, h: 0 },
];

function ResizePresets({ preview, values, onChange }: { preview: string; values: Settings; onChange: Change }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setSize({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = preview;
  }, [preview]);
  const w = Number(values.width) || 0;
  const h = Number(values.height) || 0;
  const locked = h === 0;
  return (
    <div className="mb-5">
      {size && (
        <p className="tabular mb-2 text-sm text-fg-2">
          Original {size.w} × {size.h} px
          {w > 0 && (
            <span className="text-fg-3">
              {" "}
              → {w} × {locked ? Math.round((size.h / size.w) * w) : h} px
            </span>
          )}
        </p>
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Size presets">
        {PRESETS.map((p) => {
          const on = w === p.w && h === p.h;
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={on}
              onClick={() => {
                onChange("width", p.w);
                onChange("height", p.h);
              }}
              className={cn("h-10 rounded-md border px-3 text-sm transition-colors duration-[120ms]", on ? "border-brand bg-brand-subtle font-semibold text-fg" : "border-line-strong text-fg-2 hover:border-fg/30 hover:text-fg")}
            >
              {p.label} <span className="tabular text-fg-3">{p.h ? `${p.w}×${p.h}` : `${p.w} wide`}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={locked}
          onClick={() => onChange("height", locked ? (size ? Math.round((size.h / size.w) * (w || size.w)) : 720) : 0)}
          className={cn("h-10 rounded-md border px-3 text-sm transition-colors duration-[120ms]", locked ? "border-brand bg-brand-subtle font-semibold text-fg" : "border-line-strong text-fg-2 hover:border-fg/30")}
        >
          {locked ? "Aspect ratio locked" : "Lock aspect ratio"}
        </button>
      </div>
    </div>
  );
}

/* --------------------------------- Crop --------------------------------- */

function CropPreview({ preview, values, onChange }: { preview: string; values: Settings; onChange: Change }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ start: number; pos: number } | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setSize({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = preview;
  }, [preview]);
  if (!size) return null;

  const [a, b] = String(values.crop ?? "1:1").split(":").map(Number);
  const r = a > 0 && b > 0 ? a / b : 1;
  const wide = size.w / size.h > r; // crop trims the sides, so the box moves horizontally
  const frac = wide ? (size.h * r) / size.w : size.w / r / size.h; // crop box share of the free axis
  const anchor = String(values.anchor ?? "center");
  const position = anchor === "start" ? 0 : anchor === "end" ? 100 : anchor === "custom" ? Number(values.position ?? 50) : 50;
  const offset = (1 - frac) * (position / 100) * 100; // percent of the image
  const box = wide ? { left: `${offset}%`, top: "0%", width: `${frac * 100}%`, height: "100%" } : { left: "0%", top: `${offset}%`, width: "100%", height: `${frac * 100}%` };
  const outW = Math.round(wide ? size.h * r : size.w);
  const outH = Math.round(wide ? size.h : size.w / r);

  const setPos = (p: number) => {
    onChange("anchor", "custom");
    onChange("position", Math.round(Math.min(100, Math.max(0, p))));
  };
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { start: wide ? e.clientX : e.clientY, pos: position };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !frameRef.current || frac >= 1) return;
    const rect = frameRef.current.getBoundingClientRect();
    const len = wide ? rect.width : rect.height;
    const delta = (wide ? e.clientX : e.clientY) - drag.current.start;
    setPos(drag.current.pos + (delta / (len * (1 - frac))) * 100);
  };

  return (
    <div className="mb-5">
      <p className="tabular mb-2 text-sm text-fg-2">
        Original {size.w} × {size.h} px <span className="text-fg-3">→ {outW} × {outH} px</span>
      </p>
      <div className="flex justify-center rounded-lg border border-line bg-sunken p-3">
        <div ref={frameRef} className="relative max-w-full select-none overflow-hidden" style={{ aspectRatio: `${size.w} / ${size.h}`, height: "min(280px, 60vw)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="size-full object-fill" draggable={false} />
          <div
            role="slider"
            tabIndex={0}
            aria-label="Crop position"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(position)}
            aria-orientation={wide ? "horizontal" : "vertical"}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 10 : 2;
              if (["ArrowLeft", "ArrowUp"].includes(e.key)) {
                e.preventDefault();
                setPos(position - step);
              } else if (["ArrowRight", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                setPos(position + step);
              }
            }}
            className={cn("absolute touch-none border-2 border-white outline-offset-2 ring-1 ring-ink/40", frac < 1 && (wide ? "cursor-ew-resize" : "cursor-ns-resize"))}
            style={{ ...box, boxShadow: "0 0 0 9999px rgb(17 17 17 / 0.7)" }}
          >
            <span className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border border-white/30" />
              ))}
            </span>
          </div>
        </div>
      </div>
      <p className="mt-1.5 text-meta text-fg-3">{frac >= 1 ? "The image already has this aspect ratio." : `Drag the bright area, or use the arrow keys, to choose what to keep.`}</p>
    </div>
  );
}
