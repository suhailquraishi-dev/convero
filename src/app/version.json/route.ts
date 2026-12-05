import { BUILD_ID, RELEASE } from "@/lib/build";

export const dynamic = "force-static";

/** GET /version.json tells which release and commit a deployment serves. */
export function GET() {
  return Response.json(
    { build: BUILD_ID, ...RELEASE },
    { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } },
  );
}
