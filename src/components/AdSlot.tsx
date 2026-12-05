import { AD_SLOTS, ADSENSE_CLIENT, ADSENSE_SCRIPT_SRC, adsenseScriptLoading, adUnitsEnabled, type AdSlotId } from "@/lib/ads";
import { AdUnit } from "./AdUnit";

/**
 * A Google AdSense ad unit with a reserved size. Renders nothing unless all of these hold
 * (see src/lib/ads.ts): production deploy, script not switched off, NEXT_PUBLIC_ADS=1,
 * a slot ID for this placement, and the current route is allowed to show ads.
 * Placement rules:
 *  - Never inside or beside the uploader, file list, format selectors, convert or download controls, or navigation.
 *  - Always reserves its height, so an ad that loads late cannot shift the page.
 *  - Always labelled "Advertisement", and visually separate from Convero's own UI.
 */
const SIZES: Record<AdSlotId, string> = {
  /** Between content sections on wide pages. */
  "home-mid": "h-[100px] md:h-[90px]",
  /** Below a tool's supporting content, never next to the workspace. */
  "tool-content": "h-[250px] md:h-[90px]",
};

export function AdSlot({ id }: { id: AdSlotId }) {
  const slot = AD_SLOTS[id];
  if (!adUnitsEnabled() || !slot) return null;
  return <AdUnit client={ADSENSE_CLIENT} slot={slot} sizeClass={SIZES[id]} scriptSrc={adsenseScriptLoading() === "deferred" ? ADSENSE_SCRIPT_SRC : null} />;
}
