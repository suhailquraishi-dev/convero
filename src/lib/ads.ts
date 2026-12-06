/**
 * Single source of truth for Google AdSense on Convero.
 *
 * Site verification uses the `google-adsense-account` meta tag, which is always in the
 * server-rendered head and costs nothing. The ad script itself is heavy (measured at about
 * 260 KB of JS and 170 ms of extra blocking time on the homepage), so it is loaded only when needed:
 *  1. Never outside production deploys (DEPLOY_ENV=production, from VERCEL_ENV or the Cloudflare build branch, or NODE_ENV=production when
 *     not on Vercel). Never in `next dev` or Vercel previews.
 *  2. NEXT_PUBLIC_ADSENSE_SCRIPT chooses how it loads:
 *       unset or "head" (default): a server-rendered async tag in <head> on every page, as Google's snippet asks.
 *       "auto": loaded by the AdUnit component with next/script lazyOnload (browser idle after load),
 *         only on pages that actually render an ad unit (NEXT_PUBLIC_ADS=1, slot ID set, allowed route).
 *       "0": kill switch, never loaded.
 *  3. Ad units render only when NEXT_PUBLIC_ADS=1, a slot ID is set, and the route is allowed by `isAdRoute`.
 *
 * File contents and file names are never passed to ad code: conversion happens in the
 * browser and nothing here reads files.
 */
import { AVAILABLE_TOOLS, LIVE_CATEGORIES } from "./registry";

/** The owner's AdSense publisher ID. Override with NEXT_PUBLIC_ADSENSE_CLIENT. */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() || "ca-pub-9779361982539537";

/** "pub-..." form used in ads.txt. */
export const ADSENSE_PUBLISHER_ID = ADSENSE_CLIENT.replace(/^ca-/, "");

/** Google's certification authority ID for ads.txt (the same for every AdSense publisher). */
export const GOOGLE_ADS_TXT_CERT = "f08c47fec0942fa0";

export function isProductionDeploy() {
  const deployEnv = process.env.DEPLOY_ENV;
  if (deployEnv) return deployEnv === "production";
  return process.env.NODE_ENV === "production";
}

function scriptMode() {
  const v = process.env.NEXT_PUBLIC_ADSENSE_SCRIPT?.trim().toLowerCase();
  // Default "head": the owner pasted Google's snippet for the head, and review can look for it.
  // After approval, NEXT_PUBLIC_ADSENSE_SCRIPT=auto loads it only where an ad unit renders.
  return v === "0" || v === "off" ? "off" : v === "auto" ? "auto" : "head";
}

/** Server only: whether ad units may render at all. */
export function adUnitsEnabled() {
  return isProductionDeploy() && scriptMode() !== "off" && process.env.NEXT_PUBLIC_ADS === "1";
}

/**
 * Server only: how the AdSense script is loaded on this deploy.
 * "head": server-rendered async tag in <head> on every page.
 * "deferred": loaded by each rendered ad unit with next/script lazyOnload. null: not loaded.
 */
export function adsenseScriptLoading(): "head" | "deferred" | null {
  if (!isProductionDeploy()) return null;
  const mode = scriptMode();
  if (mode === "off") return null;
  if (mode === "head") return "head";
  return adUnitsEnabled() ? "deferred" : null;
}

export const ADSENSE_SCRIPT_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;

/** Ad unit slot IDs, created in the AdSense dashboard (Ads, By ad unit). */
export const AD_SLOTS = {
  /** Between content sections on the homepage, below the converter. */
  "home-mid": process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME?.trim() || null,
  /** Below a tool's supporting content, never next to the workspace. */
  "tool-content": process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL?.trim() || null,
} as const;

export type AdSlotId = keyof typeof AD_SLOTS;

/**
 * Routes that may show ad units. Everything else is excluded, including 404 and error
 * pages, legal and trust pages, help, the /convert workspace and any future processing
 * or download screen. Add a route here deliberately, never by default.
 */
const AD_TOOL_SLUGS = new Set(AVAILABLE_TOOLS.map((t) => t.slug));
const AD_CATEGORY_PATHS = new Set(LIVE_CATEGORIES.map((c) => `/tools/${c.id}`));

export function isAdRoute(pathname: string | null | undefined) {
  if (!pathname) return false;
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p === "/" || p === "/tools") return true;
  if (AD_CATEGORY_PATHS.has(p)) return true;
  return AD_TOOL_SLUGS.has(p.slice(1));
}

/** For review: routes that never show ad units. */
export const AD_EXCLUDED_ROUTES = [
  "/convert",
  "/help",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/cookies",
  "/security",
  "/acceptable-use",
  "404 and error pages",
] as const;
