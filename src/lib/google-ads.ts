/**
 * Google Ads conversion measurement, off unless both variables are set:
 *   NEXT_PUBLIC_GOOGLE_ADS_ID                e.g. AW-123456789
 *   NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL  e.g. AbC-D_efG-h12_34-567
 *
 * The Google tag loads only on the site's pages in production on the canonical host, never in the
 * converter (which has its own origin and blocks every other host), and never for a browser
 * marked internal. One conversion is sent per visit, when a download starts after a conversion
 * completed in the same visit. It carries no file, file name, format or tool.
 *
 * Consent Mode v2: in the EEA, the UK and Switzerland every Google storage and ad signal starts
 * denied, and Google's consent message (AdSense Privacy and messaging) updates it when the visitor
 * chooses. Elsewhere ad storage starts granted; US state opt-outs from Google's message apply.
 * This tag never builds remarketing audiences (allow_ad_personalization_signals is false).
 */
export const GOOGLE_ADS_ID = /^AW-\d{6,15}$/.test(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() ?? "") ? process.env.NEXT_PUBLIC_GOOGLE_ADS_ID!.trim() : null;
export const GOOGLE_ADS_LABEL = /^[\w-]{6,40}$/.test(process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL?.trim() ?? "")
  ? process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL!.trim()
  : null;
export const GOOGLE_ADS_ON = !!(GOOGLE_ADS_ID && GOOGLE_ADS_LABEL);

/** EEA (EU plus Iceland, Liechtenstein, Norway), United Kingdom and Switzerland. */
export const CONSENT_REQUIRED_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "IS", "LI", "NO", "GB", "CH",
];

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let loaded = false;

/** Sets consent defaults, then loads the Google tag. Safe to call more than once. */
export function loadGoogleAds() {
  if (!GOOGLE_ADS_ON || loaded || typeof window === "undefined") return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  // gtag must push the arguments object itself, as Google's snippet does.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  const gtag = window.gtag;
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    wait_for_update: 500,
    region: CONSENT_REQUIRED_REGIONS,
  });
  // Elsewhere: as AdSense already runs. Personalisation stays available to AdSense; this tag
  // itself never uses it (allow_ad_personalization_signals below).
  gtag("consent", "default", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "denied" });
  // Removes ad click details from requests when ad storage is denied.
  gtag("set", "ads_data_redaction", true);
  gtag("js", new Date());
  gtag("config", GOOGLE_ADS_ID, { allow_ad_personalization_signals: false });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ADS_ID!)}`;
  document.head.appendChild(s);
}

/** The primary acquisition conversion: a download started after a completed conversion. Once per visit. */
export function sendAdsConversion() {
  if (!GOOGLE_ADS_ON || !loaded || !window.gtag) return;
  window.gtag("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_LABEL}` });
}
