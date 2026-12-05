import { ADSENSE_PUBLISHER_ID, GOOGLE_ADS_TXT_CERT } from "@/lib/ads";

export const dynamic = "force-static";

export function GET() {
  return new Response(`google.com, ${ADSENSE_PUBLISHER_ID}, DIRECT, ${GOOGLE_ADS_TXT_CERT}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
