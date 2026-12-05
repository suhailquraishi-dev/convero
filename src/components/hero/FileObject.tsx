import { useId } from "react";
import { FILE_COLORS } from "../FileIcon";
import { FORMATS } from "@/lib/formats";
import { cn } from "@/lib/utils";

/**
 * Illustrated file objects for the hero: the large sibling of FileIcon, with
 * the same silhouette, folded corner and overhanging extension band, plus
 * contents that show what the file is. Pure SVG in a 96 by 120 box; scale it
 * with CSS. Parts that scenes animate carry `data-part` names.
 */
export type Content = "image" | "pdf" | "page" | "audio" | "audio-trimmed" | "csv" | "json" | "zip";

const BODY = "M12 1.5h52.6c1.6 0 3.1.6 4.2 1.8l24 24c1.1 1.1 1.7 2.6 1.7 4.2V108a10.5 10.5 0 0 1-10.5 10.5H12A10.5 10.5 0 0 1 1.5 108V12A10.5 10.5 0 0 1 12 1.5Z";
const FOLD = "M66 1.8V21a8 8 0 0 0 8 8h20.2";

/** Waveform heights (0 to 1), one per bar. The trim scene keeps bars 4 to 10. */
export const WAVE = [0.3, 0.55, 0.4, 0.75, 0.5, 0.95, 0.7, 1, 0.6, 0.85, 0.45, 0.65, 0.35, 0.5];
export const KEEP: [number, number] = [4, 10];

function Thumb({ c }: { c: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <g>
      <defs>
        <clipPath id={`thumb${id}`}>
          <rect x="12" y="34" width="72" height="50" rx="6" />
        </clipPath>
      </defs>
      <g clipPath={`url(#thumb${id})`}>
        <rect x="12" y="34" width="72" height="50" fill="#fff1e6" />
        <circle cx="66" cy="47" r="6" fill="#ffb27a" />
        <path d="M12 84 34 58l14 15 10-9 26 20Z" fill={c} fillOpacity={0.85} />
        <path d="M12 84 34 58l9 10-14 16Z" fill={c} />
      </g>
      <rect x="12" y="34" width="72" height="50" rx="6" fill="none" stroke="#111" strokeOpacity={0.06} />
    </g>
  );
}

function Pdf({ c }: { c: string }) {
  return (
    <g>
      <rect x="12" y="16" width="34" height="6" rx="3" fill={c} />
      {[34, 42, 50, 58].map((y, i) => (
        <rect key={y} x="12" y={y} width={[72, 64, 70, 46][i]} height="3.6" rx="1.8" fill="#d4d4d9" />
      ))}
      <rect x="12" y="66" width="30" height="16" rx="3" fill={c} fillOpacity={0.12} />
      <rect x="46" y="67" width="38" height="3.6" rx="1.8" fill="#d4d4d9" />
      <rect x="46" y="75" width="28" height="3.6" rx="1.8" fill="#d4d4d9" />
    </g>
  );
}

/** A document page rendered as a picture: the PDF layout inside an image frame. */
function Page({ c }: { c: string }) {
  return (
    <g>
      <rect x="12" y="14" width="72" height="72" rx="6" fill="#fafafa" stroke="#111" strokeOpacity={0.06} />
      <rect x="20" y="22" width="26" height="5" rx="2.5" fill="#e60023" />
      {[34, 41, 48].map((y, i) => (
        <rect key={y} x="20" y={y} width={[56, 48, 52][i]} height="3.2" rx="1.6" fill="#d4d4d9" />
      ))}
      <rect x="20" y="56" width="24" height="22" rx="3" fill={c} fillOpacity={0.18} />
      <path d="M20 78 29 68l6 6 4-3 5 7Z" fill={c} fillOpacity={0.7} />
      <rect x="50" y="57" width="26" height="3.2" rx="1.6" fill="#d4d4d9" />
      <rect x="50" y="64" width="20" height="3.2" rx="1.6" fill="#d4d4d9" />
    </g>
  );
}

function Wave({ c, trimmed }: { c: string; trimmed?: boolean }) {
  const bars = trimmed ? WAVE.slice(KEEP[0], KEEP[1] + 1) : WAVE;
  const step = 5;
  const x0 = 48 - ((bars.length - 1) * step) / 2;
  return (
    <g>
      {!trimmed && <rect data-part="selection" x={x0 + KEEP[0] * step - 3.5} y="36" width={(KEEP[1] - KEEP[0]) * step + 7} height="48" rx="4" fill={c} fillOpacity={0.12} stroke={c} strokeOpacity={0.5} />}
      {bars.map((h, i) => {
        const outside = !trimmed && (i < KEEP[0] || i > KEEP[1]);
        const len = 6 + h * 34;
        return <rect key={i} data-part={outside ? "cut" : undefined} x={x0 + i * step - 1.5} y={60 - len / 2} width="3" height={len} rx="1.5" fill={c} />;
      })}
    </g>
  );
}

function Table({ c }: { c: string }) {
  return (
    <g>
      <rect x="12" y="34" width="72" height="50" rx="5" fill="#fff" stroke="#d4d4d9" />
      <path d="M12 39a5 5 0 0 1 5-5h62a5 5 0 0 1 5 5v7H12Z" fill={c} fillOpacity={0.16} />
      {[46, 58, 70].map((y) => (
        <path key={y} d={`M12 ${y}h72`} stroke="#e4e4e7" />
      ))}
      <path d="M36 34v50M60 34v50" stroke="#e4e4e7" />
      {[0, 1, 2].map((col) => (
        <rect key={col} x={16 + col * 24} y="38.5" width="14" height="3.4" rx="1.7" fill={c} />
      ))}
      {[50.5, 62.5, 74.5].map((y, r) =>
        [0, 1, 2].map((col) => <rect key={`${r}${col}`} x={16 + col * 24} y={y} width={[12, 16, 10][(r + col) % 3]} height="3.2" rx="1.6" fill="#a1a1aa" />),
      )}
    </g>
  );
}

function Json({ c }: { c: string }) {
  const mono = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 11, fontWeight: 700 } as const;
  return (
    <g>
      <text x="12" y="38" fill={c} {...mono}>
        {"[{"}
      </text>
      {[48, 60, 72].map((y, i) => (
        <g key={y}>
          <rect x="20" y={y - 3} width={[16, 12, 18][i]} height="4" rx="2" fill="#2563eb" fillOpacity={0.75} />
          <rect x={[40, 36, 42][i]} y={y - 3} width={[24, 30, 18][i]} height="4" rx="2" fill={c} />
        </g>
      ))}
      <text x="12" y="88" fill={c} {...mono}>
        {"}]"}
      </text>
    </g>
  );
}

function Zip({ c }: { c: string }) {
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={i % 2 ? 48 : 42} y={6 + i * 7} width="6" height="4" rx="1" fill={c} fillOpacity={0.85} />
      ))}
      <rect x="40" y="62" width="16" height="20" rx="3" fill="none" stroke={c} strokeWidth="2.5" />
      <rect x="45" y="70" width="6" height="7" rx="1.5" fill={c} />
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
  const band = 14 + text.length * 8.4;
  return (
    <svg viewBox="-8 -8 112 136" className={cn("overflow-visible", className)} aria-hidden="true">
      {stacked && (
        <>
          <path d={BODY} transform="translate(9 -7)" fill="#f1f1f3" stroke="#d4d4d9" />
          <path d={BODY} transform="translate(4.5 -3.5)" fill="#f8f8f9" stroke="#d4d4d9" />
        </>
      )}
      <path d={BODY} fill="#fff" stroke="#d4d4d9" strokeWidth={1} />
      <path d={FOLD} fill={color} fillOpacity={0.1} stroke="#d4d4d9" strokeLinejoin="round" />
      {kind === "image" && <Thumb c={color} />}
      {kind === "pdf" && <Pdf c={color} />}
      {kind === "page" && <Page c={color} />}
      {kind === "audio" && <Wave c={color} />}
      {kind === "audio-trimmed" && <Wave c={color} trimmed />}
      {kind === "csv" && <Table c={color} />}
      {kind === "json" && <Json c={color} />}
      {kind === "zip" && <Zip c={color} />}
      <rect x="-6" y="92" width={band} height="20" rx="4.5" fill={color} />
      <text x={-6 + band / 2} y="106.3" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight={800} letterSpacing="0.03em" fontFamily="var(--font-manrope), system-ui, sans-serif">
        {text}
      </text>
    </svg>
  );
}
