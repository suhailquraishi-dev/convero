import { useId } from "react";
import { FILE_COLORS } from "../FileIcon";
import { FORMATS } from "@/lib/formats";
import { cn } from "@/lib/utils";

/**
 * Illustrated file objects for the hero. A white sheet with a folded corner, contents
 * that show what the file holds, and the format on a pill at the foot of the sheet.
 * Pure SVG in a 96 by 120 box (drawn with an 8 unit bleed for shadows and stacks);
 * scale it with CSS. Parts the hero animates carry `data-part` names and an `--i`
 * index for staggering; without the hero's CSS they simply show their final state.
 */
export type Content =
  | "image"
  | "image-alpha"
  | "image-filled"
  | "pdf"
  | "pages"
  | "audio"
  | "audio-select"
  | "audio-full"
  | "audio-trimmed"
  | "csv"
  | "json"
  | "zip";

const BODY = "M13 1.5h50.5c1.7 0 3.3.7 4.5 1.9l24.6 24.6c1.2 1.2 1.9 2.8 1.9 4.5V107a11.5 11.5 0 0 1-11.5 11.5H13A11.5 11.5 0 0 1 1.5 107V13A11.5 11.5 0 0 1 13 1.5Z";
const FOLD = "M64.5 2v18.5a10 10 0 0 0 10 10H93";
const GREY = "#e4e4e7";
const GREY_2 = "#d4d4d8";
const INK = "#1c1c1e";

/** Waveform heights (0 to 1), one per bar. The trim scene keeps bars 4 to 10. */
export const WAVE = [0.3, 0.52, 0.38, 0.74, 0.5, 0.92, 0.64, 1, 0.56, 0.86, 0.42, 0.66, 0.34, 0.5];
export const KEEP: [number, number] = [4, 10];

const i = (n: number) => ({ "--i": n }) as React.CSSProperties;

/** Sunset art: sun, cloud and two ranges of hills, clipped to a shape. */
function Art({ x, y, w, h, c, clip }: { x: number; y: number; w: number; h: number; c: string; clip: "rect" | "circle" }) {
  const id = useId().replace(/:/g, "");
  const bx = (f: number) => x + w * f;
  const by = (f: number) => y + h * f;
  return (
    <g>
      <defs>
        <clipPath id={`art${id}`}>{clip === "circle" ? <circle cx={bx(0.5)} cy={by(0.5)} r={Math.min(w, h) / 2} /> : <rect x={x} y={y} width={w} height={h} rx={5} />}</clipPath>
      </defs>
      <g clipPath={`url(#art${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={c} fillOpacity={0.12} />
        <circle cx={bx(0.68)} cy={by(0.34)} r={Math.min(w, h) * 0.12} fill={c} fillOpacity={0.55} />
        <path d={`M${x} ${by(1)} V${by(0.72)} L${bx(0.34)} ${by(0.46)} L${bx(0.62)} ${by(0.7)} L${bx(0.8)} ${by(0.56)} L${bx(1)} ${by(0.72)} V${by(1)}Z`} fill={c} />
      </g>
    </g>
  );
}

/** Transparency checkerboard inside a rounded frame. */
function Checker({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <g>
      <defs>
        <pattern id={`chk${id}`} width="8" height="8" patternUnits="userSpaceOnUse" x={x} y={y}>
          <rect width="8" height="8" fill="#fff" />
          <rect width="4" height="4" fill="#efeff1" />
          <rect x="4" y="4" width="4" height="4" fill="#efeff1" />
        </pattern>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx="6" fill={`url(#chk${id})`} />
    </g>
  );
}

/** PNG: the round artwork on a transparent background. JPG: the same artwork, transparent areas filled. */
function Picture({ c, mode }: { c: string; mode: "alpha" | "filled" | "plain" }) {
  if (mode === "plain") return <Art x={11} y={14} w={74} h={70} c={c} clip="rect" />;
  return (
    <g>
      <Checker x={11} y={14} w={74} h={70} />
      {mode === "filled" && <rect x="11" y="14" width="74" height="70" rx="6" fill="#fff" />}
      <Art x={20} y={18} w={56} h={62} c={c} clip="circle" />
      <rect x="11" y="14" width="74" height="70" rx="6" fill="none" stroke="#111" strokeOpacity={0.07} />
    </g>
  );
}

function Line({ x, y, w, fill = GREY_2, part, n }: { x: number; y: number; w: number; fill?: string; part?: string; n?: number }) {
  return <rect data-part={part} style={n === undefined ? undefined : i(n)} x={x} y={y} width={w} height="3.4" rx="1.7" fill={fill} />;
}

function Doc({ c }: { c: string }) {
  return (
    <g>
      <rect x="14" y="17" width="36" height="6" rx="3" fill={INK} />
      <Line x={14} y={29} w={20} fill={c} />
      {[41, 49, 57, 65, 73].map((y, k) => (
        <Line key={y} x={14} y={y} w={[66, 58, 63, 52, 40][k]} />
      ))}
    </g>
  );
}

/** A PDF page saved as an image: the page, framed as a picture. */
function Pages({ c }: { c: string }) {
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="6" fill={c} fillOpacity={0.12} />
      <rect x="26" y="21" width="44" height="56" rx="3" fill="#fff" />
      <rect x="31" y="27" width="20" height="4" rx="2" fill={INK} />
      {[36, 42, 48, 54, 60, 66].map((y, k) => (
        <rect key={y} x="31" y={y} width={[34, 28, 32, 26, 30, 18][k]} height="2.6" rx="1.3" fill={GREY_2} />
      ))}
    </g>
  );
}

function Wave({ c, variant }: { c: string; variant: "compact" | "select" | "full" | "trimmed" }) {
  const trimmed = variant === "trimmed";
  const full = variant === "full";
  // WAV is drawn at a finer resolution than MP3: the same sound, with nothing thrown away.
  const base = trimmed ? WAVE.slice(KEEP[0], KEEP[1] + 1) : WAVE;
  const bars = full ? base.flatMap((h, k) => (k < base.length - 1 ? [h, (h + base[k + 1]) / 2 + (k % 2 ? 0.08 : -0.08)] : [h])) : base;
  const step = full ? 2.5 : 5;
  const bw = full ? 1.7 : 3.2;
  const x0 = 48 - ((bars.length - 1) * step) / 2;
  const mid = 49;
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="8" fill={c} fillOpacity={0.08} />
      {variant === "select" && <rect data-part="selection" x={x0 + KEEP[0] * step - 3.5} y="22" width={(KEEP[1] - KEEP[0]) * step + 7} height="54" rx="4" fill={c} fillOpacity={0.14} stroke={c} strokeOpacity={0.5} />}
      {bars.map((h, k) => {
        const outside = variant === "select" && (k < KEEP[0] || k > KEEP[1]);
        // MP3 is drawn coarser (stepped heights).
        const level = variant === "compact" || variant === "select" ? Math.max(0.25, Math.round(h * 3) / 3) : Math.min(1, Math.max(0.1, h));
        const len = 6 + level * 40;
        return (
          <rect
            key={k}
            data-part={outside ? "cut" : full ? "bar" : undefined}
            style={i(k)}
            x={x0 + k * step - bw / 2}
            y={mid - len / 2}
            width={bw}
            height={len}
            rx={bw / 2}
            fill={c}
          />
        );
      })}
      <rect x="17" y="77" width="62" height="2" rx="1" fill={c} fillOpacity={0.2} />
      <rect data-part={variant === "full" ? "playhead" : undefined} x="17" y="77" width={variant === "full" || variant === "trimmed" ? 62 : 24} height="2" rx="1" fill={c} fillOpacity={0.7} />
    </g>
  );
}

function Table({ c }: { c: string }) {
  const cols = [13, 37, 61];
  const rows = [38, 50, 62, 74];
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="6" fill="#fff" stroke={GREY} />
      <path d="M11 20a6 6 0 0 1 6-6h62a6 6 0 0 1 6 6v12H11Z" fill={c} fillOpacity={0.14} />
      {cols.map((x) => (
        <rect key={x} x={x + 3} y="21.2" width="14" height="3.6" rx="1.8" fill={c} />
      ))}
      {rows.map((y, r) => (
        <g key={y}>
          {cols.map((x, col) => (
            <rect key={col} x={x + 3} y={y - 1.7} width={[16, 12, 18, 10][(r + col) % 4]} height="3.4" rx="1.7" fill={col === 0 ? "#a1a1aa" : GREY_2} />
          ))}
        </g>
      ))}
      <path d="M35 32v52M59 32v52" stroke={GREY} />
    </g>
  );
}

function Json({ c }: { c: string }) {
  const mono = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontWeight: 700 } as const;
  // One object per CSV row: key width, value colour, value width.
  const lines: [number, string, number][] = [
    [14, "#4ade80", 22],
    [10, "#fbbf24", 10],
    [16, "#4ade80", 18],
    [12, "#7dd3fc", 14],
  ];
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="6" fill="#18181b" />
      <text x="18" y="29" fill="#f4f4f5" fontSize="8.5" {...mono}>
        {"[{"}
      </text>
      {lines.map(([kw, vc, vw], k) => {
        const y = 37 + k * 9;
        return (
          <g key={y} data-part="line" style={i(k)}>
            <rect x="24" y={y - 1.7} width={kw} height="3.4" rx="1.7" fill="#93b4ff" />
            <rect x={27 + kw} y={y - 1.7} width="2" height="3.4" rx="1" fill="#71717a" />
            <rect x={32 + kw} y={y - 1.7} width={vw} height="3.4" rx="1.7" fill={vc} />
          </g>
        );
      })}
      <text x="18" y="76" fill="#f4f4f5" fontSize="8.5" {...mono}>
        {"}]"}
      </text>
      <rect x="11" y="14" width="74" height="70" rx="6" fill="none" stroke={c} strokeOpacity={0.35} />
    </g>
  );
}

function Zip({ c }: { c: string }) {
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="8" fill={c} fillOpacity={0.08} />
      {Array.from({ length: 7 }, (_, k) => (
        <rect key={k} x={k % 2 ? 49 : 43} y={18 + k * 6.5} width="6" height="4" rx="1.2" fill={c} fillOpacity={0.85} />
      ))}
      <rect x="40.5" y="64" width="17" height="16" rx="4" fill="#fff" stroke={c} strokeWidth="2.2" />
      <rect x="46" y="69" width="6" height="7" rx="1.6" fill={c} />
    </g>
  );
}

/** The sheet without the folded corner: contents are clipped to it so they never run under the fold. */
const CONTENT_CLIP = "M1.5 1.5H64.5V20.5a10 10 0 0 0 10 10H94.5V118.5H1.5Z";

export function FileObject({
  format,
  content,
  label,
  stacked,
  className,
}: {
  format: string;
  content?: Content;
  label?: string;
  /** Sheets behind: a file made from several. */
  stacked?: boolean;
  className?: string;
}) {
  const info = FORMATS[format];
  const color = FILE_COLORS[info?.category ?? "document"];
  const kind: Content =
    content ?? (format === "csv" ? "csv" : format === "json" ? "json" : format === "zip" ? "zip" : info?.category === "image" ? "image" : info?.category === "audio" ? "audio" : "pdf");
  const text = (label ?? info?.label ?? format).toUpperCase();
  const pill = 16 + text.length * 7.6;
  const clip = useId().replace(/:/g, "");
  return (
    <svg viewBox="-8 -8 112 136" className={cn("overflow-visible", className)} aria-hidden="true">
      {stacked && (
        <>
          <path d={BODY} transform="translate(9 -7)" fill="#f4f4f5" stroke={GREY} />
          <path d={BODY} transform="translate(4.5 -3.5)" fill="#fafafa" stroke={GREY} />
        </>
      )}
      <path d={BODY} fill="#fff" stroke={GREY} strokeWidth={1} />
      <clipPath id={`sheet${clip}`}>
        <path d={CONTENT_CLIP} />
      </clipPath>
      <g clipPath={`url(#sheet${clip})`}>
      {kind === "image" && <Picture c={color} mode="plain" />}
      {kind === "image-alpha" && <Picture c={color} mode="alpha" />}
      {kind === "image-filled" && <Picture c={color} mode="filled" />}
      {kind === "pdf" && <Doc c={color} />}
      {kind === "pages" && <Pages c={color} />}
      {kind === "audio" && <Wave c={color} variant="compact" />}
      {kind === "audio-select" && <Wave c={color} variant="select" />}
      {kind === "audio-full" && <Wave c={color} variant="full" />}
      {kind === "audio-trimmed" && <Wave c={color} variant="trimmed" />}
      {kind === "csv" && <Table c={color} />}
      {kind === "json" && <Json c={color} />}
      {kind === "zip" && <Zip c={color} />}
      </g>
      <path d={FOLD} fill={color} fillOpacity={0.12} stroke={GREY} strokeLinejoin="round" />
      <rect x="11" y="94" width={pill} height="16" rx="8" fill={color} />
      <text x={11 + pill / 2} y="105.4" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight={700} letterSpacing="0.06em" fontFamily="var(--font-manrope), system-ui, sans-serif">
        {text}
      </text>
    </svg>
  );
}
