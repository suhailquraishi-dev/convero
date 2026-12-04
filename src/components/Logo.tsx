import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Brand logo (horizontal lockup) from public/brand.
 * tone="light" sits on dark surfaces (reversed lockup), tone="dark" on light surfaces (primary lockup).
 */
export function Logo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const src = tone === "light" ? "/brand/logo-horizontal-reversed.svg" : "/brand/logo-horizontal-primary.svg";
  return (
    <Link href="/" className={cn("inline-flex shrink-0 items-center", className)} aria-label="Convero home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Convero" width={136} height={28} className="h-7 w-auto" />
    </Link>
  );
}
