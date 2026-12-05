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

function Glyph({ category, color }: { category: Category; color: string }) {
  const p = { stroke: color, strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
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
  className,
}: {
  format?: string | null;
  label?: string;
  category?: Category;
  size?: number | string;
  className?: string;
}) {
  const info = format ? FORMATS[format] : undefined;
  const cat: Category = category ?? info?.category ?? "document";
  const text = (label ?? info?.label ?? "FILE").slice(0, 4).toUpperCase();
  const color = FILE_COLORS[cat];
  const bandW = text.length >= 4 ? 19 : text.length === 3 ? 16 : 13;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("shrink-0 overflow-visible", className)}>
      <path d={DOC} transform="translate(0 1)" fill="#111111" fillOpacity={0.07} />
      <path d={DOC} fill="#ffffff" stroke="#d5d5db" strokeWidth={1} />
      <path d="M18.6 2.7V8a1.6 1.6 0 0 0 1.6 1.6h5.6" fill={color} fillOpacity={0.12} stroke="#d5d5db" strokeWidth={1} strokeLinejoin="round" />
      <Glyph category={cat} color={color} />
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
