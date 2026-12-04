import { Category, FORMATS } from "@/lib/formats";
import { cn } from "@/lib/utils";

/**
 * File-format icon family: one document silhouette with a folded corner and
 * the extension on a coloured band. Colours are per file family and
 * deliberately independent of the brand red (only PDF uses red, by convention).
 * Decorative: always pair with a visible text label.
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
  size?: number;
  className?: string;
}) {
  const info = format ? FORMATS[format] : undefined;
  const cat: Category = category ?? info?.category ?? "document";
  const text = (label ?? info?.label ?? "FILE").slice(0, 4).toUpperCase();
  const color = FILE_COLORS[cat];
  const fontSize = text.length >= 4 ? 7 : 8;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d="M8.5 2.5h10.6c.53 0 1.04.21 1.41.59l5.4 5.4c.38.37.59.88.59 1.41V27.5a2 2 0 0 1-2 2h-16a2 2 0 0 1-2-2v-23a2 2 0 0 1 2-2Z" fill="#fff" stroke="#d0d0d6" />
      <path d="M19 2.75V8a1.5 1.5 0 0 0 1.5 1.5h5.25" stroke="#d0d0d6" />
      <rect x="3" y="16" width="20" height="10" rx="2" fill={color} />
      <text x="13" y="23.3" textAnchor="middle" fill="#fff" fontSize={fontSize} fontWeight={700} fontFamily="var(--font-manrope), system-ui, sans-serif" letterSpacing="0.02em">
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
