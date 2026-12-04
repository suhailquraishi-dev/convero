import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Official horizontal lockup from public/brand. "light" surfaces get the primary
 * lockup, "dark" surfaces the reversed one. Rendered at 26 px high (126 px wide),
 * above the kit's 120 px minimum; clear space comes from surrounding padding.
 */
export function Logo({ surface = "light", className }: { surface?: "light" | "dark"; className?: string }) {
  const src = surface === "dark" ? "/brand/logo-horizontal-reversed.svg" : "/brand/logo-horizontal-primary.svg";
  return (
    <Link href="/" className={cn("inline-flex shrink-0 items-center rounded-sm", className)} aria-label="Convero home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Convero" width={126} height={26} className="h-[26px] w-auto" />
    </Link>
  );
}
