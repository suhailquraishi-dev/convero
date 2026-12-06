/** Visit channel, funnel and counting rules (src/lib/attribution.ts). */
import { expect, test } from "@playwright/test";
import { classify, countingAllowed, Funnel, slug, stageFor } from "../../src/lib/attribution";
import { CONSENT_REQUIRED_REGIONS } from "../../src/lib/google-ads";

const SELF = "convero.online";

test("channels from click ids, campaign tags and referrers", () => {
  const c = (search: string, ref = "") => classify(search, ref, SELF);
  expect(c("?gclid=abc")).toEqual({ channel: "google-ads", source: "google", campaign: null });
  expect(c("?gbraid=x&utm_campaign=Launch India").channel).toBe("google-ads");
  expect(c("?gad_source=1").channel).toBe("google-ads");
  expect(c("?utm_source=google&utm_medium=cpc&utm_campaign=jpg-png")).toEqual({ channel: "google-ads", source: "google", campaign: "jpg-png" });
  expect(c("?utm_source=bing&utm_medium=cpc").channel).toBe("paid-other");
  expect(c("?utm_source=newsletter&utm_medium=email").channel).toBe("email");
  expect(c("?utm_source=producthunt").channel).toBe("campaign");
  expect(c("", "https://www.google.co.in/")).toEqual({ channel: "organic-search", source: "google", campaign: null });
  expect(c("", "https://www.bing.com/search?q=x").channel).toBe("organic-search");
  expect(c("", "https://duckduckgo.com/").channel).toBe("organic-search");
  expect(c("", "https://gemini.google.com/app")).toEqual({ channel: "ai-assistant", source: "google", campaign: null });
  expect(c("", "https://chatgpt.com/").channel).toBe("ai-assistant");
  expect(c("?utm_source=chatgpt.com").channel).toBe("ai-assistant");
  expect(c("", "https://www.perplexity.ai/").channel).toBe("ai-assistant");
  expect(c("", "https://www.reddit.com/r/x").channel).toBe("social");
  expect(c("", "https://t.co/abc").channel).toBe("social");
  expect(c("", "https://alternativeto.net/software/x/")).toEqual({ channel: "referral", source: "alternativeto", campaign: null });
  expect(c("", "https://convero.online/jpg-to-png").channel).toBe("direct");
  expect(c("", "")).toEqual({ channel: "direct", source: null, campaign: null });
  expect(c("", "not a url").channel).toBe("direct");
});

test("sources and campaigns are short slugs, never free text", () => {
  expect(slug("Big Sale! 50% off")).toBe("big-sale-50-off");
  expect(slug("www.Example.com")).toBe("example-com");
  expect(slug("x".repeat(100))!.length).toBe(40);
  expect(slug("")).toBeNull();
  expect(slug("<script>")).toBe("script");
  const v = classify("?utm_source=me@example.com&utm_campaign=Hello World", "", SELF);
  expect(v.source).toBe("me-example-com");
  expect(v.campaign).toBe("hello-world");
});

test("funnel: each stage once per visit, and a download counts only after a conversion", () => {
  const f = new Funnel();
  expect(f.reach("downloaded")).toBeNull();
  expect(f.reach("converted")).toBeNull(); // not landed yet
  expect(f.reach("landed")).toBe("landed");
  expect(f.reach("landed")).toBeNull();
  expect(f.reach("downloaded")).toBeNull();
  expect(f.reach("converted")).toBe("converted"); // the JSON and CSV editors convert typed text without a file
  expect(f.reach("file-added")).toBe("file-added");
  expect(f.reach("downloaded")).toBe("downloaded");
  expect(f.reach("downloaded")).toBeNull();
  expect(stageFor("files_added")).toBe("file-added");
  expect(stageFor("sample_used")).toBe("file-added");
  expect(stageFor("conversion_completed")).toBe("converted");
  expect(stageFor("download_initiated")).toBe("downloaded");
  expect(stageFor("search_selected")).toBeNull();
});

test("counting: production on the canonical host only, never internal or automated", () => {
  const base = { environment: "production", host: "convero.online", siteHost: "convero.online", internal: false, webdriver: false };
  expect(countingAllowed(base)).toBe(true);
  expect(countingAllowed({ ...base, environment: "preview" })).toBe(false);
  expect(countingAllowed({ ...base, environment: "local" })).toBe(false);
  expect(countingAllowed({ ...base, host: "convero-amber.vercel.app" })).toBe(false);
  expect(countingAllowed({ ...base, host: "convero-git-x.vercel.app" })).toBe(false);
  expect(countingAllowed({ ...base, internal: true })).toBe(false);
  expect(countingAllowed({ ...base, webdriver: true })).toBe(false);
  expect(countingAllowed({ ...base, siteHost: "" })).toBe(false);
});

test("Google Ads consent defaults cover the EEA, UK and Switzerland", () => {
  for (const r of ["DE", "FR", "IE", "NO", "IS", "LI", "GB", "CH"]) expect(CONSENT_REQUIRED_REGIONS).toContain(r);
  expect(CONSENT_REQUIRED_REGIONS).toHaveLength(32);
  for (const r of ["IN", "US", "CA", "AU"]) expect(CONSENT_REQUIRED_REGIONS).not.toContain(r);
});
