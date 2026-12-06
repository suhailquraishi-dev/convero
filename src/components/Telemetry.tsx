"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ANALYTICS_PROVIDER, type EventName, type EventProps } from "@/lib/analytics";
import { classify, countingAllowed, Funnel, FUNNEL, isInternal, stageFor, type Stage, type Visit } from "@/lib/attribution";
import { RELEASE } from "@/lib/build";
import { GOOGLE_ADS_ON, loadGoogleAds, sendAdsConversion } from "@/lib/google-ads";
import { installGlobalHandlers } from "@/lib/monitoring";
import { SITE_URL } from "@/lib/site";

/**
 * GoatCounter endpoint, e.g. "https://convero.goatcounter.com/count". Counting is on only when
 * this and NEXT_PUBLIC_ANALYTICS_PROVIDER are both set, and only in production on the canonical
 * host (lib/attribution.ts, countingAllowed): previews, the vercel.app address, local builds,
 * automated browsers and browsers marked internal at /internal send nothing.
 *
 * No GoatCounter script is loaded. Each pageview or event is one image request to this endpoint,
 * built here, and only on the site's pages: the converter runs on its own origin and passes its
 * cleaned events up (lib/embed.ts). GoatCounter sets no cookies; it receives the page path (never
 * the query string), the referring site on the first pageview, campaign tags, screen size, and
 * the browser's usual request headers.
 */
const GOATCOUNTER_URL = process.env.NEXT_PUBLIC_GOATCOUNTER_URL?.trim() || null;
const ENDPOINT = GOATCOUNTER_URL && /^https:\/\/[a-z0-9-]+\.goatcounter\.com\/count$/.test(GOATCOUNTER_URL) ? GOATCOUNTER_URL : null;
const COUNTING = !!(ANALYTICS_PROVIDER && ENDPOINT);
/** Visits and the funnel are followed when either GoatCounter or Google Ads measurement is set up. */
const CONFIGURED = COUNTING || GOOGLE_ADS_ON;
const SITE_HOST = (() => {
  try {
    return new URL(SITE_URL).hostname;
  } catch {
    return "";
  }
})();

/** Decided once per page load. */
let allowed: boolean | null = null;
function measuring() {
  if (allowed === null) {
    allowed =
      typeof window !== "undefined" &&
      countingAllowed({ environment: RELEASE.environment, host: location.hostname, siteHost: SITE_HOST, internal: isInternal(), webdriver: !!navigator.webdriver });
  }
  return allowed;
}

function send(params: Record<string, string | undefined>) {
  if (!COUNTING || !ENDPOINT || !measuring()) return;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) q.set(k, v);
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

function eventTitle(p: EventProps, visit: Visit | null) {
  const fields = Object.entries(p)
    .filter(([k]) => k !== "tool")
    .map(([k, v]) => `${k}=${v}`);
  if (visit) fields.push(`channel=${visit.channel}`);
  return fields.join(" ") || "-";
}

/* --------------------------- the visit, in memory --------------------------- */

let visit: Visit | null = null;
let landing = "/";
const funnel = new Funnel();

/** Counts a funnel stage once per visit: "funnel/google-ads/3-converted", titled with source and landing page. */
function reach(stage: Stage) {
  if (!visit || !funnel.reach(stage)) return;
  const n = FUNNEL.indexOf(stage) + 1;
  send({ p: `funnel/${visit.channel}/${n}-${stage}`, t: `${visit.source ?? "none"} ${landing}${visit.campaign ? ` ${visit.campaign}` : ""}`, e: "true" });
  // Primary acquisition event: a download started after a completed conversion in this visit.
  if (stage === "downloaded") sendAdsConversion();
}

// Connected when this module loads, before any page effect can call track().
if (CONFIGURED && typeof window !== "undefined") {
  window.converoAnalytics = (name, props) => {
    send({ p: eventPath(name, props), t: eventTitle(props, visit), e: "true" });
    const stage = stageFor(name);
    if (stage) reach(stage);
  };
}

function Pageviews() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (!pathname || !measuring()) return;
    const isFirst = first.current;
    first.current = false;
    if (isFirst) {
      visit = classify(location.search, document.referrer, location.hostname);
      landing = pathname;
    }
    send({
      p: pathname,
      t: document.title.slice(0, 120),
      r: isFirst ? externalReferrer() : undefined,
      q: isFirst ? campaign() : undefined,
      s: `${screen.width},${screen.height},${window.devicePixelRatio || 1}`,
    });
    if (isFirst) reach("landed");
  }, [pathname]);
  return null;
}

/** Connects error monitoring, analytics and (when configured) Google Ads conversion measurement. Renders nothing. */
export function Telemetry() {
  // The converter iframe is part of the page around it: nothing here runs inside it except
  // error handlers, which pass reports up to the page.
  const embedded = usePathname()?.startsWith("/embed");
  useEffect(() => installGlobalHandlers(), []);
  useEffect(() => {
    if (!embedded && GOOGLE_ADS_ON && measuring()) loadGoogleAds();
  }, [embedded]);
  return CONFIGURED && !embedded ? <Pageviews /> : null;
}
