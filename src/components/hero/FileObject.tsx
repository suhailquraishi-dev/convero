import { useId } from "react";
import { FILE_COLORS } from "../FileIcon";
import { FORMATS } from "@/lib/formats";
import { cn } from "@/lib/utils";

/**
 * Illustrated file objects for the hero. A white sheet with a folded corner,
 * contents that show what the file holds, and the format on a pill at the
 * foot of the sheet. Flat colour only: each family colour at full strength
 * for accents and as light tints for surfaces. Pure SVG in a 96 by 120 box;
 * scale it with CSS. Parts that scenes animate carry `data-part` names.
 */
export type Content = "image" | "pdf" | "page" | "audio" | "audio-trimmed" | "csv" | "json" | "zip";

const BODY = "M13 1.5h50.5c1.7 0 3.3.7 4.5 1.9l24.6 24.6c1.2 1.2 1.9 2.8 1.9 4.5V107a11.5 11.5 0 0 1-11.5 11.5H13A11.5 11.5 0 0 1 1.5 107V13A11.5 11.5 0 0 1 13 1.5Z";
const FOLD = "M64.5 2v18.5a10 10 0 0 0 10 10H93";
const GREY = "#e4e4e7";
const GREY_2 = "#d4d4d8";

/** Waveform heights (0 to 1), one per bar. The trim scene keeps bars 4 to 10. */
export const WAVE = [0.28, 0.5, 0.36, 0.72, 0.52, 0.92, 0.66, 1, 0.58, 0.84, 0.44, 0.62, 0.34, 0.48];
export const KEEP: [number, number] = [4, 10];

/** A small landscape: sky tint, sun, two ranges of hills. Used by images and rendered pages. */
function Scene({ x, y, w, h, c, r = 7 }: { x: number; y: number; w: number; h: number; c: string; r?: number }) {
  const id = useId().replace(/:/g, "");
  const bx = (f: number) => x + w * f;
  const by = (f: number) => y + h * f;
  return (
    <g>
      <defs>
        <clipPath id={`scene${id}`}>
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      <g clipPath={`url(#scene${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={c} fillOpacity={0.1} />
        <circle cx={bx(0.74)} cy={by(0.3)} r={Math.min(w, h) * 0.11} fill="#ffb27a" />
        <g fill="#fff" fillOpacity={0.92}>
          <circle cx={bx(0.24)} cy={by(0.27)} r={h * 0.06} />
          <circle cx={bx(0.31)} cy={by(0.23)} r={h * 0.08} />
          <rect x={bx(0.2)} y={by(0.25)} width={w * 0.2} height={h * 0.08} rx={h * 0.04} />
        </g>
        <path d={`M${x} ${by(1)} V${by(0.62)} L${bx(0.3)} ${by(0.42)} L${bx(0.55)} ${by(0.62)} L${bx(0.78)} ${by(0.48)} L${bx(1)} ${by(0.64)} V${by(1)}Z`} fill={c} fillOpacity={0.35} />
        <path d={`M${x} ${by(1)} V${by(0.78)} L${bx(0.24)} ${by(0.6)} L${bx(0.5)} ${by(0.82)} L${bx(0.72)} ${by(0.68)} L${bx(1)} ${by(0.86)} V${by(1)}Z`} fill={c} />
      </g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke="#111" strokeOpacity={0.06} />
    </g>
  );
}

function Line({ x, y, w, fill = GREY_2 }: { x: number; y: number; w: number; fill?: string }) {
  return <rect x={x} y={y} width={w} height="3.4" rx="1.7" fill={fill} />;
}

function Doc({ c }: { c: string }) {
  return (
    <g>
      <rect x="13" y="15" width="30" height="5.5" rx="2.75" fill="#1c1c1e" />
      <Line x={13} y={25} w={20} fill={c} />
      {[35, 41.5, 48].map((y, i) => (
        <Line key={y} x={13} y={y} w={[56, 50, 54][i]} />
      ))}
      <Scene x={13} y={57} w={32} h={22} c={c} r={4} />
      {[58.5, 65, 71.5, 78].map((y, i) => (
        <Line key={y} x={50} y={y} w={[33, 28, 31, 20][i]} />
      ))}
    </g>
  );
}

/** A PDF page saved as an image: the page sits inside a picture frame. */
function Page({ c }: { c: string }) {
  return (
    <g>
      <rect x="11" y="12" width="74" height="72" rx="7" fill={c} fillOpacity={0.08} />
      <rect x="20" y="18" width="56" height="60" rx="3" fill="#fff" stroke="#111" strokeOpacity={0.07} />
      <rect x="25" y="24" width="20" height="4" rx="2" fill="#1c1c1e" />
      {[32, 37, 42].map((y, i) => (
        <rect key={y} x="25" y={y} width={[44, 38, 42][i]} height="2.6" rx="1.3" fill={GREY_2} />
      ))}
      <Scene x={25} y={49} w={22} h={22} c={FILE_COLORS.pdf} r={2.5} />
      {[50, 55, 60, 65].map((y, i) => (
        <rect key={y} x="51" y={y} width={[20, 16, 19, 12][i]} height="2.6" rx="1.3" fill={GREY_2} />
      ))}
    </g>
  );
}

function Wave({ c, trimmed }: { c: string; trimmed?: boolean }) {
  const bars = trimmed ? WAVE.slice(KEEP[0], KEEP[1] + 1) : WAVE;
  const step = 5;
  const x0 = 48 - ((bars.length - 1) * step) / 2;
  const mid = 50;
  return (
    <g>
      <rect x="11" y="16" width="74" height="68" rx="8" fill={c} fillOpacity={0.08} />
      {!trimmed && <rect data-part="selection" x={x0 + KEEP[0] * step - 3.5} y="24" width={(KEEP[1] - KEEP[0]) * step + 7} height="52" rx="4" fill={c} fillOpacity={0.14} stroke={c} strokeOpacity={0.5} />}
      {bars.map((h, i) => {
        const outside = !trimmed && (i < KEEP[0] || i > KEEP[1]);
        const len = 6 + h * 38;
        return <rect key={i} data-part={outside ? "cut" : undefined} x={x0 + i * step - 1.6} y={mid - len / 2} width="3.2" height={len} rx="1.6" fill={c} />;
      })}
      <rect x="17" y="77.5" width="62" height="2" rx="1" fill={c} fillOpacity={0.2} />
      <rect x="17" y="77.5" width={trimmed ? 62 : 24} height="2" rx="1" fill={c} fillOpacity={0.7} />
    </g>
  );
}

function Table({ c }: { c: string }) {
  const cols = [13, 37, 61];
  const rows = [36, 48, 60, 72];
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="6" fill="#fff" stroke={GREY} />
      <path d="M11 20a6 6 0 0 1 6-6h62a6 6 0 0 1 6 6v10H11Z" fill={c} fillOpacity={0.14} />
      {cols.map((x) => (
        <rect key={x} x={x + 3} y="20.3" width="14" height="3.6" rx="1.8" fill={c} />
      ))}
      {rows.map((y, r) => (
        <g key={y}>
          {r % 2 === 1 && <rect x="11.5" y={y - 6} width="73" height="12" fill="#f6f6f7" />}
          {cols.map((x, col) => (
            <rect key={col} x={x + 3} y={y - 1.7} width={[16, 12, 18, 10][(r + col) % 4]} height="3.4" rx="1.7" fill={col === 0 ? "#a1a1aa" : GREY_2} />
          ))}
        </g>
      ))}
      <path d="M35 30v54M59 30v54" stroke={GREY} />
    </g>
  );
}

function Json({ c }: { c: string }) {
  const mono = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontWeight: 700 } as const;
  const lines: [number, number, string, number][] = [
    // indent, key width, value colour, value width
    [1, 14, "#0b7d56", 22],
    [1, 10, "#b45309", 10],
    [1, 16, "#0b7d56", 18],
  ];
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="6" fill="#18181b" />
      {[26, 37, 48, 59, 70].map((y, i) => (
        <text key={y} x="17" y={y + 2.6} fill="#71717a" fontSize="6.5" {...mono}>
          {i + 1}
        </text>
      ))}
      <text x="26" y="28.6" fill="#f4f4f5" fontSize="9" {...mono}>
        {"[{"}
      </text>
      {lines.map(([, kw, vc, vw], i) => {
        const y = 37 + i * 11;
        return (
          <g key={y}>
            <rect x="32" y={y - 1.7} width={kw} height="3.4" rx="1.7" fill="#7aa2ff" />
            <rect x={35 + kw} y={y - 1.7} width="2" height="3.4" rx="1" fill="#71717a" />
            <rect x={40 + kw} y={y - 1.7} width={vw} height="3.4" rx="1.7" fill={vc === "#0b7d56" ? "#4ade80" : "#fbbf24"} />
          </g>
        );
      })}
      <text x="26" y="72.6" fill="#f4f4f5" fontSize="9" {...mono}>
        {"}]"}
      </text>
      <rect x="11" y="14" width="74" height="70" rx="6" fill="none" stroke={c} strokeOpacity={0.4} />
    </g>
  );
}

function Zip({ c }: { c: string }) {
  return (
    <g>
      <rect x="11" y="14" width="74" height="70" rx="8" fill={c} fillOpacity={0.08} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={i % 2 ? 49 : 43} y={18 + i * 6.5} width="6" height="4" rx="1.2" fill={c} fillOpacity={0.85} />
      ))}
      <rect x="40.5" y="64" width="17" height="16" rx="4" fill="#fff" stroke={c} strokeWidth="2.2" />
      <rect x="46" y="69" width="6" height="7" rx="1.6" fill={c} />
    </g>
  );
}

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
  const kind: Content = content ?? (format === "csv" ? "csv" : format === "json" ? "json" : format === "zip" ? "zip" : info?.category === "image" ? "image" : info?.category === "audio" ? "audio" : "pdf");
  const text = (label ?? info?.label ?? format).toUpperCase();
  const pill = 16 + text.length * 7.6;
  return (
    <svg viewBox="-8 -8 112 136" className={cn("overflow-visible", className)} aria-hidden="true">
      {stacked && (
        <>
          <path d={BODY} transform="translate(9 -7)" fill="#f4f4f5" stroke={GREY} />
          <path d={BODY} transform="translate(4.5 -3.5)" fill="#fafafa" stroke={GREY} />
        </>
      )}
      <path d={BODY} fill="#fff" stroke={GREY} strokeWidth={1} />
      <path d={FOLD} fill={color} fillOpacity={0.12} stroke={GREY} strokeLinejoin="round" />
      {kind === "image" && <Scene x={11} y={14} w={74} h={70} c={color} />}
      {kind === "pdf" && <Doc c={color} />}
      {kind === "page" && <Page c={color} />}
      {kind === "audio" && <Wave c={color} />}
      {kind === "audio-trimmed" && <Wave c={color} trimmed />}
      {kind === "csv" && <Table c={color} />}
      {kind === "json" && <Json c={color} />}
      {kind === "zip" && <Zip c={color} />}
      <rect x="11" y="94" width={pill} height="16" rx="8" fill={color} />
      <text x={11 + pill / 2} y="105.4" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight={700} letterSpacing="0.06em" fontFamily="var(--font-manrope), system-ui, sans-serif">
        {text}
      </text>
      <rect x={17 + pill} y="100.3" width={Math.max(8, 74 - pill - 10)} height="3.4" rx="1.7" fill={GREY} />
    </svg>
  );
}
