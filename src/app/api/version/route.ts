import { BUILT_AT, RELEASE } from "@/lib/build";
import { PRESETS } from "@/lib/landing";
import { AVAILABLE_TOOLS } from "@/lib/registry";

// Rendered on every request and never stored by a browser or the CDN, so it always shows what is live.
export const dynamic = "force-dynamic";

const NO_STORE = "no-store, max-age=0";

/** GET /api/version: which release a deployment serves. Public, holds nothing sensitive. */
export function GET() {
  return Response.json(
    {
      version: RELEASE.version,
      commit: RELEASE.commit,
      builtAt: BUILT_AT,
      availableTools: AVAILABLE_TOOLS.length,
      presetLandingPages: PRESETS.length,
    },
    { headers: { "Cache-Control": NO_STORE, "CDN-Cache-Control": NO_STORE, "Vercel-CDN-Cache-Control": NO_STORE } },
  );
}
