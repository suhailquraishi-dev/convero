import { BUILT_AT, RELEASE } from "@/lib/build";
import { PRESETS } from "@/lib/landing";
import { AVAILABLE_TOOLS } from "@/lib/registry";

// Written once per build (it changes only with a deploy). Never stored by a browser or a CDN: see
// VERSION_HEADERS in src/lib/http-rules.ts.
export const dynamic = "force-static";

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
    { headers: { "Cache-Control": NO_STORE, "CDN-Cache-Control": NO_STORE } },
  );
}
