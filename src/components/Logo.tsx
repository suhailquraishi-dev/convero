import Link from "next/link";
import { cn } from "@/lib/utils";

/** Wordmark with a simple two-arrow mark: one file in, one file out. */
export function Logo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const fg = tone === "light" ? "text-on-dark" : "text-fg";
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2", fg, className)} aria-label="Convero home">
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="24" height="24" rx="7" fill="currentColor" fillOpacity="0.12" />
        <path d="M7 10.5h10.5l-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19 15.5H8.5l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
      </svg>
      <span className="text-[20px] font-semibold tracking-[-0.02em]">Convero.</span>
    </Link>
  );
}
