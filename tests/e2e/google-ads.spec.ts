/**
 * Google Ads conversion measurement and consent, end to end in a browser, against a build made
 * as production would be with test IDs (npm run test:ads). Google's tag is replaced by an empty
 * script and GoatCounter by an empty image, so nothing reaches Google or GoatCounter; the test
 * reads exactly what the site gives the tag through window.dataLayer.
 *
 * Skipped in the normal suite, whose build has no Google Ads IDs.
 */
import { expect, test, type Page } from "@playwright/test";
import { addFiles, converter, reveal, sample } from "./helpers";

const ID = "AW-123456789";
const LABEL = "TestLabel_123";
test.skip(process.env.ADS_E2E !== "1", "needs the build from npm run test:ads");
test.skip(({ browserName }) => browserName !== "chromium", "measurement logic is browser independent; run once");

/** dataLayer entries as plain arrays (gtag pushes arguments objects). */
const layer = (page: Page) => page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)) as unknown[][]);
const conversions = async (page: Page) => (await layer(page)).filter((e) => e[0] === "event" && e[1] === "conversion");

async function visitor(page: Page) {
  // A real visitor's browser: not automated. Playwright sets navigator.webdriver, which the site
  // treats as "do not count".
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
  const tagRequests: string[] = [];
  const counts: string[] = [];
  const order: string[] = [];
  await page.route(/googletagmanager\.com\/gtag\/js/, async (r) => {
    tagRequests.push(r.request().url());
    // Record what the page had told the tag by the time the tag arrives.
    order.push(...(await r.request().frame().evaluate(() => (window.dataLayer ?? []).map((a) => String(Array.from(a as ArrayLike<unknown>).slice(0, 2))))));
    await r.fulfill({ contentType: "text/javascript", body: "" });
  });
  await page.route(/goatcounter\.com\/count/, async (r) => {
    counts.push(decodeURIComponent(r.request().url()));
    await r.fulfill({ contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAAAAACwAAAAAAQABAAA=", "base64") });
  });
  await page.route(/googlesyndication|doubleclick|adtrafficquality|fundingchoices|googleadservices/, (r) => r.abort());
  return { tagRequests, counts, order };
}

test("one conversion per visit, only after a completed conversion is downloaded, with nothing about the file", async ({ page }) => {
  const v = await visitor(page);
  await page.goto("/jpg-to-png?utm_source=google&utm_medium=cpc&utm_campaign=launch&gclid=test-click");
  await expect.poll(() => v.tagRequests.length).toBe(1);
  expect(v.tagRequests[0]).toBe(`https://www.googletagmanager.com/gtag/js?id=${ID}`);

  // Consent defaults and settings come before the tag is configured.
  const start = await layer(page);
  const kinds = start.map((e) => `${e[0]} ${typeof e[1] === "string" ? e[1] : ""}`.trim());
  expect(kinds.slice(0, 5)).toEqual(["consent default", "consent default", "set ads_data_redaction", "js", `config ${ID}`]);
  expect(start[4][2]).toEqual({ allow_ad_personalization_signals: false });
  expect(await conversions(page)).toEqual([]);

  // Adding a file and converting is not yet a conversion.
  await addFiles(page, [sample("convero-sample-photo.jpg")]);
  await converter(page).getByTestId("run").click();
  const dl = converter(page).getByTestId("download-result").first();
  await expect(dl).toBeVisible({ timeout: 45_000 });
  await page.waitForTimeout(500);
  expect(await conversions(page)).toEqual([]);

  // The download is the conversion: exactly one, carrying only where to send it.
  await reveal(page, dl);
  await Promise.all([page.waitForEvent("download"), dl.click()]);
  await expect.poll(() => conversions(page)).toEqual([["event", "conversion", { send_to: `${ID}/${LABEL}` }]]);

  // A second download in the same visit does not count again.
  await Promise.all([page.waitForEvent("download"), dl.click()]);
  await page.waitForTimeout(500);
  expect(await conversions(page)).toHaveLength(1);

  // The funnel, attributed to Google Ads, each step once; no file name anywhere in what is sent.
  const funnel = v.counts.map((u) => u.match(/p=(funnel\/[^&]+)/)?.[1]).filter(Boolean);
  expect(funnel).toEqual(["funnel/google-ads/1-landed", "funnel/google-ads/2-file-added", "funnel/google-ads/3-converted", "funnel/google-ads/4-downloaded"]);
  expect(v.counts.join(" ")).not.toContain("convero-sample-photo");
  expect(v.counts.join(" ")).not.toContain("test-click"); // the click id itself is never counted
  expect(JSON.stringify(await layer(page))).not.toContain("convero-sample-photo");
});

test("consent: EEA, UK and Switzerland start fully denied, the tag waits for the consent message, and redaction is on", async ({ page }) => {
  const v = await visitor(page);
  await page.goto("/");
  await expect.poll(() => v.tagRequests.length).toBe(1);
  const [regional, elsewhere, redaction] = await layer(page);
  expect(regional[1]).toBe("default");
  const r = regional[2] as Record<string, unknown>;
  expect(r).toMatchObject({ ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied", wait_for_update: 500 });
  const regions = r.region as string[];
  for (const c of ["DE", "FR", "IE", "NL", "IT", "ES", "PL", "SE", "GB", "CH", "NO", "IS", "LI"]) expect(regions).toContain(c);
  expect(regions).toHaveLength(32); // 27 EU + 3 EEA + UK + Switzerland
  expect(regions).not.toContain("IN");
  expect(regions).not.toContain("US");
  expect(elsewhere[2]).toMatchObject({ analytics_storage: "denied" });
  expect(redaction).toEqual(["set", "ads_data_redaction", true]);
  // The consent defaults were in place before Google's tag arrived.
  expect(v.order.slice(0, 2)).toEqual(["consent,default", "consent,default"]);
});

test("the converter never gets the Google tag, and internal browsers never load it", async ({ page }) => {
  const v = await visitor(page);
  await page.goto("/png-to-jpg");
  await expect.poll(() => v.tagRequests.length).toBe(1);
  const frame = page.frames().find((f) => f.url().includes("/embed/"));
  expect(frame, "converter frame").toBeTruthy();
  expect(await frame!.evaluate(() => [typeof window.gtag, (window.dataLayer ?? []).length, document.querySelectorAll('script[src*="googletagmanager"]').length])).toEqual([
    "undefined",
    0,
    0,
  ]);

  await page.goto("/internal");
  await page.getByRole("button", { name: "Exclude this browser" }).click();
  await expect(page.getByTestId("internal-status")).toContainText("marked internal");
  const before = v.tagRequests.length;
  const counted = v.counts.length;
  await page.goto("/jpg-to-png?gclid=test-click");
  await page.waitForTimeout(1500);
  expect(v.tagRequests.length).toBe(before);
  expect(v.counts.length).toBe(counted);
  expect(await page.evaluate(() => typeof window.gtag)).toBe("undefined");
});
