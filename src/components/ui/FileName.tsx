import { cn } from "@/lib/utils";

/**
 * A file name that truncates in the middle, so the end of the name and the
 * extension stay visible: "holiday-photo-from-the-b…0042.jpg". Pure CSS, no
 * measuring. The full name is in the title and in the text for screen readers.
 */
export function FileName({ name, className, dim }: { name: string; className?: string; dim?: string }) {
  const dot = name.lastIndexOf(".");
  const keep = Math.min(name.length, (dot > 0 ? name.length - dot : 0) + 5);
  const head = name.slice(0, name.length - keep);
  const tail = name.slice(name.length - keep);
  return (
    <span className={cn("block min-w-0", className)} title={dim ? dim + name : name}>
      <span className="sr-only">{dim ? dim + name : name}</span>
      <span className="flex min-w-0" aria-hidden="true">
        {dim && <span className="shrink truncate font-normal text-fg-3">{dim}</span>}
        {head && <span className="min-w-[2ch] truncate">{head}</span>}
        <span className="shrink-0 whitespace-pre">{tail}</span>
      </span>
    </span>
  );
}
