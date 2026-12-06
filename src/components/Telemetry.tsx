"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ANALYTICS_PROVIDER, type EventName, type EventProps } from "@/lib/analytics";
import { installGlobalHandlers } from "@/lib/monitoring";

/**
 * GoatCounter endpoint, e.g. "https://convero.goatcounter.com/count". Counting is on only when
 * this and NEXT_PUBLIC_ANALYTICS_PROVIDER are both set.
 *
 * No GoatCounter script is loaded. Each pageview or event is one image request to this endpoint,
 * built here, so no third-party code ever runs on pages that handle files. GoatCounter sets no
 * cookies; it receives the page path (never the query string), the referring site on the first
 * pageview, campaign tags, screen size, and the browser's usual request headers.
 */
const GOATCOUNTER_URL = process.env.NEXT_PUBLIC_GOATCOUNTER_URL?.trim() || null;
const ENDPOINT = GOATCOUNTER_URL && /^https:\/\/[a-z0-9-]+\.goatcounter\.com\/count$/.test(GOATCOUNTER_URL) ? GOATCOUNTER_URL : null;
const COUNTING = !!(ANALYTICS_PROVIDER && ENDPOINT);

function send(params: Record<string, string | undefined>) {
  if (!ENDPOINT) return;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) q.set(k, v);
  // Headless automation is flagged so GoatCounter can drop it (153: WebDriver).
  if (navigator.webdriver) q.set("b", "153");
  q.set("rnd", Math.random().toString(36).slice(2, 8));
  const img = new Image();
  img.referrerPolicy = "no-referrer";
  img.src = `${ENDPOINT}?${q}`;
}

/** Referrer for the first pageview only: another site's origin and path, without its query. */
function externalReferrer() {
  try {
    if (!document.referrer) return undefined;
    const r = new URL(document.referrer);
    if (r.origin === location.origin) return undefined;
    return r.origin + r.pathname;
  } catch {
    return undefined;
  }
}

/** Only campaign tags are passed on from the query string; nothing else in it is sent. */
function campaign() {
  const p = new URLSearchParams(location.search);
  const keep = new URLSearchParams();
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "ref"]) {
    const v = p.get(k);
    if (v && /^[\w.-]{1,60}$/.test(v)) keep.set(k, v);
  }
  const s = keep.toString();
  return s ? `?${s}` : undefined;
}

/** "conversion_completed/png-to-jpg", with the remaining fields in the title. */
function eventPath(name: EventName, p: EventProps) {
  const subject = p.tool ?? p.preset ?? p.format;
  return subject ? `${name}/${subject}` : name;
}

function eventTitle(p: EventProps) {
  return Object.entries(p)
    .filter(([k]) => k !== "tool")
    .map(([k, v]) => `${k}=${v}`)
    .join(" ") || "-";
}

// Connected when this module loads, before any page effect can call track().
if (COUNTING && typeof window !== "undefined") {
  window.converoAnalytics = (name, props) => send({ p: eventPath(name, props), t: eventTitle(props), e: "true" });
}

function Pageviews() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (!COUNTING || !pathname) return;
    const isFirst = first.current;
    first.current = false;
    send({
      p: pathname,
      t: document.title.slice(0, 120),
      r: isFirst ? externalReferrer() : undefined,
      q: isFirst ? campaign() : undefined,
      s: `${screen.width},${screen.height},${window.devicePixelRatio || 1}`,
    });
  }, [pathname]);
  return null;
}

/** Connects error monitoring and analytics. Renders nothing. */
export function Telemetry() {
  useEffect(() => installGlobalHandlers(), []);
  // The converter iframe is part of the page around it: it is not counted as a pageview.
  const embedded = usePathname()?.startsWith("/embed");
  return COUNTING && !embedded ? <Pageviews /> : null;
}
