/**
 * Optional advertising slot, off by default. Turn it on with
 * NEXT_PUBLIC_ADS=1 (and later the ad network's script). Rules:
 *  - Never inside or beside the uploader, file list, convert or download controls.
 *  - Always reserves its height, so an ad that loads late cannot shift the page.
 *  - Always labelled "Advertisement", and visually separate from Convero's own UI.
 * Each placement has a fixed size so layout stays predictable.
 */
const SIZES = {
  /** Between content sections on wide pages. */
  "home-mid": "h-[100px] md:h-[90px]",
  /** Below a tool's supporting content, never next to the workspace. */
  "tool-content": "h-[250px] md:h-[90px]",
} as const;

export type AdSlotId = keyof typeof SIZES;

export const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS === "1";

export function AdSlot({ id }: { id: AdSlotId }) {
  if (!ADS_ENABLED) return null;
  return (
    <aside aria-label="Advertisement" className="mx-auto w-full max-w-[728px]">
      <p className="mb-1 text-xs text-fg-3">Advertisement</p>
      <div data-ad-slot={id} className={`${SIZES[id]} w-full overflow-hidden rounded-md border border-dashed border-line bg-sunken`} />
    </aside>
  );
}
