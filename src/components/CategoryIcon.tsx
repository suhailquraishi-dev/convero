import { Archive, Braces, FileText, Image as ImageIcon, Music, Type, Video, FileType } from "lucide-react";
import type { Category } from "@/lib/formats";

const ICONS = {
  image: ImageIcon,
  pdf: FileText,
  audio: Music,
  video: Video,
  document: FileType,
  developer: Braces,
  archive: Archive,
  font: Type,
} as const;

export function CategoryIcon({ category, size = 18, className }: { category: Category; size?: number; className?: string }) {
  const Icon = ICONS[category];
  return <Icon size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
}
