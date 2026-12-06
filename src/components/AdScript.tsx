"use client";

import { usePathname } from "next/navigation";
import { ADSENSE_SCRIPT_SRC } from "@/lib/ads";

/**
 * The AdSense script for the review period (NEXT_PUBLIC_ADSENSE_SCRIPT=head). Never on the
 * converter's own pages (/embed): files are handled there, and its Content-Security-Policy would
 * block the script anyway. React places this tag in the document head.
 */
export function AdScript() {
  if (usePathname()?.startsWith("/embed")) return null;
  return <script async src={ADSENSE_SCRIPT_SRC} crossOrigin="anonymous" />;
}
