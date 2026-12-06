/**
 * Convero on Cloudflare Workers. Every page, script and image is a static asset that Cloudflare
 * serves without running this code (free and unlimited). This Worker runs only for addresses with
 * no matching file, which is rare:
 *
 * - site: /embed goes to the converter's host; an address with capitals (/JPG-to-PNG) gets one 308 to the lowercase address, as
 *   src/proxy.ts does on Vercel; anything else unknown gets the 404 page.
 * - app (the converter's host): anything that is not a converter file goes to the site, as the
 *   host redirects in next.config.ts do on Vercel.
 *
 * Responses made here do not get _headers, so they carry the same headers themselves.
 * Settings come from wrangler.json "vars", written by scripts/cloudflare-assets.mjs.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = JSON.parse(env.HEADERS);

    if (env.ROLE === "app" && !/^\/(embed|_next)(\/|$)/.test(url.pathname)) {
      return Response.redirect(`${env.SITE_ORIGIN}${url.pathname}${url.search}`, 307);
    }

    // The site never serves the converter beside its ads (there are no /embed files on the site).
    if (env.ROLE === "site" && env.APP_ORIGIN && /^\/embed(\/|$)/.test(url.pathname)) {
      return Response.redirect(`${env.APP_ORIGIN}${url.pathname}${url.search}`, 307);
    }

    // Same rule as src/proxy.ts: paths with a capital letter and no file extension, outside /_next.
    if (env.ROLE === "site" && /[A-Z]/.test(url.pathname) && !/\.[^/]*$/.test(url.pathname) && !url.pathname.startsWith("/_next/")) {
      url.pathname = url.pathname.toLowerCase();
      return Response.redirect(url.toString(), 308);
    }

    const page = await env.ASSETS.fetch(new Request(new URL("/404.html", url), { method: "GET" }));
    const out = new Headers({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" });
    for (const h of headers) out.set(h.key, h.value);
    return new Response(request.method === "HEAD" ? null : page.body, { status: 404, headers: out });
  },
};
