"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { isAdRoute } from "@/lib/ads";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Client half of AdSlot: checks the route, loads the AdSense script lazily (deduplicated by id,
 * unless it is already in the head) and asks AdSense to fill the unit once.
 */
export function AdUnit({ client, slot, sizeClass, scriptSrc }: { client: string; slot: string; sizeClass: string; scriptSrc: string | null }) {
  const pathname = usePathname();
  const allowed = isAdRoute(pathname);
  const pushed = useRef(false);

  useEffect(() => {
    if (!allowed || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // The script may be blocked or not loaded yet; the reserved space simply stays empty.
    }
  }, [allowed]);

  if (!allowed) return null;
  return (
    <aside aria-label="Advertisement" className="mx-auto w-full max-w-[728px]">
      <p className="mb-1 text-xs text-fg-3">Advertisement</p>
      <div className={`${sizeClass} w-full overflow-hidden rounded-md bg-sunken`}>
        <ins className="adsbygoogle" style={{ display: "block", width: "100%", height: "100%" }} data-ad-client={client} data-ad-slot={slot} />
      </div>
      {scriptSrc && <Script id="adsbygoogle" src={scriptSrc} strategy="lazyOnload" crossOrigin="anonymous" />}
    </aside>
  );
}
