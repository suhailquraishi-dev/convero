/**
 * Where a visit came from, and how far it got. Privacy-conscious by design:
 *
 * - The channel is worked out once, on the first page of a visit, from the referring site's host
 *   and campaign tags. Nothing is stored: it lives in memory for this tab, so a reload or a new
 *   tab starts a new visit.
 * - Only a channel name, a short source (a host such as "google" or a utm_source value) and the
 *   landing page path are kept. No click id, query text, IP address or identifier is sent.
 * - Funnel stages are counted once per visit, so "reached download" means visits, not clicks.
 */

export type Channel = "google-ads" | "paid-other" | "organic-search" | "ai-assistant" | "social" | "email" | "campaign" | "referral" | "direct";

export const FUNNEL = ["landed", "file-added", "converted", "downloaded"] as const;
export type Stage = (typeof FUNNEL)[number];

const AI = /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|copilot\.microsoft\.com|gemini\.google\.com|claude\.ai|you\.com|phind\.com|meta\.ai|chat\.deepseek\.com|grok\.com)$/;
const SEARCH = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|yahoo\.com|yandex\.[a-z.]+|ecosia\.org|baidu\.com|search\.brave\.com|startpage\.com|naver\.com|qwant\.com)$/;
const SOCIAL = /(^|\.)(facebook\.com|fb\.com|instagram\.com|t\.co|twitter\.com|x\.com|linkedin\.com|lnkd\.in|reddit\.com|youtube\.com|pinterest\.[a-z.]+|quora\.com|whatsapp\.com|wa\.me|telegram\.org|t\.me|threads\.net|tiktok\.com|news\.ycombinator\.com)$/;
const PAID = /^(cpc|ppc|paid|paidsearch|paid-search|paid_search|sem|display|cpm)$/;

/** Lowercase letters, digits and hyphens, at most 40: safe to send and to show in a dashboard. */
export function slug(v: string | null | undefined) {
  const s = (v ?? "").toLowerCase().replace(/^www\./, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return s || null;
}

/** "google" from www.google.co.in, "chatgpt" from chatgpt.com: the recognisable part of a host. */
function shortHost(host: string) {
  const parts = host.replace(/^www\./, "").split(".");
  if (parts.length > 2 && /^(co|com|org|net|ac|gov)$/.test(parts[parts.length - 2])) return parts[parts.length - 3];
  return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
}

export interface Visit {
  channel: Channel;
  /** A short source name, or null when there is none (direct). */
  source: string | null;
  /** Campaign name from utm_campaign, when tagged. */
  campaign: string | null;
}

/**
 * The channel of a visit from its first page: the query string (campaign tags and ad click ids)
 * and document.referrer. selfHost is the site's own host, so internal referrers count as direct.
 */
export function classify(search: string, referrer: string, selfHost: string): Visit {
  const q = new URLSearchParams(search);
  const utmSource = slug(q.get("utm_source"));
  const utmMedium = (q.get("utm_medium") ?? "").toLowerCase();
  const campaign = slug(q.get("utm_campaign"));
  // Google Ads adds one of these click ids when auto-tagging is on.
  if (q.has("gclid") || q.has("gbraid") || q.has("wbraid") || q.has("gad_source")) return { channel: "google-ads", source: "google", campaign };
  if (PAID.test(utmMedium)) return { channel: utmSource === "google" ? "google-ads" : "paid-other", source: utmSource, campaign };
  if (/^(email|e-mail|newsletter)$/.test(utmMedium)) return { channel: "email", source: utmSource, campaign };
  if (/^(social|social-network|social-media|sm)$/.test(utmMedium)) return { channel: "social", source: utmSource, campaign };

  let host = "";
  try {
    host = referrer ? new URL(referrer).hostname.toLowerCase() : "";
  } catch {
    host = "";
  }
  if (host && host !== selfHost) {
    const source = slug(shortHost(host));
    if (AI.test(host)) return { channel: "ai-assistant", source, campaign };
    if (SEARCH.test(host)) return { channel: "organic-search", source, campaign };
    if (SOCIAL.test(host)) return { channel: "social", source, campaign };
    if (utmSource) return { channel: "campaign", source: utmSource, campaign };
    return { channel: "referral", source, campaign };
  }
  if (utmSource) {
    // Tagged links opened from apps (no referrer): AI assistants sometimes add utm_source themselves.
    if (/^(chatgpt|openai|perplexity|copilot|gemini|claude)/.test(utmSource)) return { channel: "ai-assistant", source: utmSource, campaign };
    return { channel: "campaign", source: utmSource, campaign };
  }
  return { channel: "direct", source: null, campaign: null };
}

/** The funnel stage an analytics event completes, if any. */
export function stageFor(event: string): Stage | null {
  if (event === "files_added" || event === "sample_used") return "file-added";
  if (event === "conversion_completed") return "converted";
  if (event === "download_initiated") return "downloaded";
  return null;
}

/** What must happen first. Text typed into the JSON and CSV editors converts without a file. */
const NEEDS: Record<Stage, Stage[]> = { landed: [], "file-added": ["landed"], converted: ["landed"], downloaded: ["converted"] };

/**
 * Funnel bookkeeping for one visit. Each stage counts once, and only after what must come first,
 * so a download with no completed conversion in this visit is not counted as one.
 */
export class Funnel {
  private reached = new Set<Stage>();
  /** Returns the stage newly reached, or null. */
  reach(stage: Stage): Stage | null {
    if (this.reached.has(stage)) return null;
    if (NEEDS[stage].some((s) => !this.reached.has(s))) return null;
    this.reached.add(stage);
    return stage;
  }
  has(stage: Stage) {
    return this.reached.has(stage);
  }
}

/**
 * Whether this page view may be counted: production builds on the canonical host only, never in
 * previews, on the vercel.app address, in local builds, in automated browsers or in a browser the
 * owner marked as internal (see /internal).
 */
export function countingAllowed(o: { environment: string; host: string; siteHost: string; internal: boolean; webdriver: boolean }) {
  return o.environment === "production" && !!o.siteHost && o.host === o.siteHost && !o.internal && !o.webdriver;
}

/** localStorage key set by /internal to exclude the owner's own browsers from statistics. */
export const INTERNAL_KEY = "convero-internal";

export function isInternal() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(INTERNAL_KEY) === "1";
  } catch {
    return false;
  }
}
