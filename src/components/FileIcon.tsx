import { Category, FORMATS } from "@/lib/formats";
import { cn } from "@/lib/utils";

/**
 * Convero file-format icon family. One document silhouette with a soft drop
 * edge, a tinted fold, a small glyph for the file family (image, audio,
 * video, document, archive, code, font) and the extension on a band that
 * overhangs the left edge. Colours are per family and independent of the
 * brand red (only PDF uses red, by convention). Decorative: pair with text.
 */
export const FILE_COLORS: Record<Category, string> = {
  image: "#d9480f",
  pdf: "#e60023",
  audio: "#6d3fd6",
  video: "#1f5fd6",
  document: "#1971c2",
  developer: "#0b7d56",
  archive: "#946200",
  font: "#3f3f46",
};

const DOC = "M8 2.5h10.2c.5 0 1 .2 1.4.6l5.8 5.8c.4.4.6.9.6 1.4V28a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 28V4A1.5 1.5 0 0 1 8 2.5Z";

function Glyph({ category, format, color }: { category: Category; format?: string | null; color: string }) {
  const p = { stroke: color, strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  // Data formats get a picture of their structure: a table for CSV, braces for JSON.
  if (format === "csv")
    return (
      <g>
        <rect x="10.5" y="7.8" width="11" height="8.6" rx="1.2" {...p} strokeWidth={1.2} />
        <path d="M10.5 10.7h11M10.5 13.5h11M14.2 7.8v8.6M17.8 7.8v8.6" stroke={color} strokeWidth={1} />
        <path d="M10.5 9c0-.7.5-1.2 1.2-1.2h8.6c.7 0 1.2.5 1.2 1.2v1.7h-11V9Z" fill={color} fillOpacity={0.25} />
      </g>
    );
  if (format === "json")
    return (
      <g>
        <path d="M13.2 8c-1.3 0-1.9.6-1.9 1.8v1.1c0 .7-.4 1.1-1.1 1.1.7 0 1.1.4 1.1 1.1v1.1c0 1.2.6 1.8 1.9 1.8M18.8 8c1.3 0 1.9.6 1.9 1.8v1.1c0 .7.4 1.1 1.1 1.1-.7 0-1.1.4-1.1 1.1v1.1c0 1.2-.6 1.8-1.9 1.8" {...p} strokeWidth={1.3} />
        <circle cx="16" cy="12" r="1" fill={color} />
      </g>
    );
  switch (category) {
    case "image":
      return (
        <g>
          <path d="M10.5 15.2l3.2-3.6 2.3 2.4 1.5-1.5 2.5 2.7" {...p} />
          <circle cx="18.6" cy="8.9" r="1.3" fill={color} />
        </g>
      );
    case "audio":
      return <path d="M11 11.5v2M13.5 9v7M16 10.5v4M18.5 8v9M21 11v3" {...p} />;
    case "video":
      return <path d="M13.5 8.6v6.8l5.6-3.4-5.6-3.4Z" fill={color} stroke={color} strokeWidth={1} strokeLinejoin="round" />;
    case "archive":
      return <path d="M15 4v2.4M17 6.4v2.4M15 8.8v2.4M17 11.2v2.4M15 13.6v2" {...p} />;
    case "developer":
      return <path d="M13 9.2l-2.6 2.8 2.6 2.8M19 9.2l2.6 2.8-2.6 2.8M16.9 8.4l-1.8 7.2" {...p} />;
    case "font":
      return (
        <text x="16" y="15.4" textAnchor="middle" fill={color} fontSize="8" fontWeight={700} fontFamily="Georgia, serif">
          Aa
        </text>
      );
    default:
      // pdf and documents: lines of text
      return <path d="M10.5 9h8M10.5 12h11M10.5 15h6" {...p} />;
  }
}

export function FileIcon({
  format,
  label,
  category,
  size = 32,
  stacked = false,
  className,
}: {
  format?: string | null;
  label?: string;
  category?: Category;
  size?: number | string;
  /** Draw sheets behind the file, for results made from several files (a merged PDF). */
  stacked?: boolean;
  className?: string;
}) {
  const info = format ? FORMATS[format] : undefined;
  const cat: Category = category ?? info?.category ?? "document";
  const text = (label ?? info?.label ?? "FILE").slice(0, 4).toUpperCase();
  const color = FILE_COLORS[cat];
  const bandW = text.length >= 4 ? 19 : text.length === 3 ? 16 : 13;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("shrink-0 overflow-visible", className)}>
      {stacked && (
        <>
          <path d={DOC} transform="translate(3.2 -2.6)" fill="#f4f4f5" stroke="#d5d5db" strokeWidth={1} />
          <path d={DOC} transform="translate(1.6 -1.3)" fill="#fafafa" stroke="#d5d5db" strokeWidth={1} />
        </>
      )}
      <path d={DOC} transform="translate(0 1)" fill="#111111" fillOpacity={0.07} />
      <path d={DOC} fill="#ffffff" stroke="#d5d5db" strokeWidth={1} />
      <path d="M18.6 2.7V8a1.6 1.6 0 0 0 1.6 1.6h5.6" fill={color} fillOpacity={0.12} stroke="#d5d5db" strokeWidth={1} strokeLinejoin="round" />
      <Glyph category={cat} format={format} color={color} />
      <rect x="3" y="19" width={bandW} height="8" rx="1.75" fill={color} />
      <text
        x={3 + bandW / 2}
        y="25.1"
        textAnchor="middle"
        fill="#ffffff"
        fontSize={text.length >= 4 ? 6.2 : 6.8}
        fontWeight={800}
        fontFamily="var(--font-manrope), system-ui, sans-serif"
        letterSpacing="0.02em"
      >
        {text}
      </text>
    </svg>
  );
}

/** Representative format for each family, used where a category needs an icon. */
export const CATEGORY_FORMAT: Record<Category, string> = {
  image: "png",
  pdf: "pdf",
  audio: "mp3",
  video: "mp4",
  document: "docx",
  developer: "json",
  archive: "zip",
  font: "ttf",
};
