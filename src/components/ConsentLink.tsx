"use client";

import { useRouter } from "next/navigation";

type GoogleFC = { callbackQueue: unknown[]; showRevocationMessage?: () => void };

/**
 * "Privacy and cookie choices": reopens Google's consent message so a visitor can change or
 * withdraw consent. Shown only where the ad script can run (production). Google's Privacy &
 * messaging only shows a message in regions where one is configured in the AdSense account;
 * elsewhere this falls back to the cookie policy.
 */
export function ConsentLink({ className }: { className?: string }) {
  const router = useRouter();
  const open = () => {
    const w = window as unknown as { googlefc?: GoogleFC };
    w.googlefc = w.googlefc ?? { callbackQueue: [] };
    w.googlefc.callbackQueue = w.googlefc.callbackQueue ?? [];
    let shown = false;
    w.googlefc.callbackQueue.push(() => {
      if (w.googlefc?.showRevocationMessage) {
        shown = true;
        w.googlefc.showRevocationMessage();
      }
    });
    // No consent message loaded (blocked, or not configured for this region): explain instead.
    setTimeout(() => {
      if (!shown) router.push("/cookies#choices");
    }, 1500);
  };
  return (
    <button type="button" onClick={open} className={className}>
      Privacy and cookie choices
    </button>
  );
}
