"use client";

import { useRouter } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Pair {
  slug: string;
  from: string;
  to: string;
}

/**
 * Source and destination selectors for format pairs. They reflect the current URL, offer only
 * pairs that work, and switching opens the canonical page for the new pair. Files already added
 * go along when the new tool can take them (see Workspace, "convero:switch-tool").
 * Native selects: keyboard, type-to-find and mobile pickers work without extra code.
 */
export function PairSwitcher({ pairs, current, labels }: { pairs: Pair[]; current: Pair; labels: Record<string, string> }) {
  const router = useRouter();
  const sources = [...new Set(pairs.map((p) => p.from))];
  const targets = pairs.filter((p) => p.from === current.from).map((p) => p.to);
  const reverse = pairs.find((p) => p.from === current.to && p.to === current.from);

  const go = (slug: string) => {
    if (slug === current.slug) return;
    const e = new CustomEvent("convero:switch-tool", { detail: { slug }, cancelable: true });
    // The workspace takes over when it has files to carry; otherwise just navigate.
    if (window.dispatchEvent(e)) router.push(`/${slug}`);
  };
  const pickSource = (from: string) => {
    const options = pairs.filter((p) => p.from === from);
    go((options.find((p) => p.to === current.to) ?? options[0]).slug);
  };
  const pickTarget = (to: string) => go(pairs.find((p) => p.from === current.from && p.to === to)!.slug);

  const select =
    "h-10 min-w-0 cursor-pointer appearance-none rounded-md border border-line-strong bg-surface bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2371717a%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:12px] bg-[right_10px_center] bg-no-repeat py-0 pl-3 pr-8 text-sm font-semibold text-fg transition-colors duration-[120ms] hover:border-fg/30 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20";

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Choose formats">
      <label className="flex items-center gap-2 text-sm text-fg-2">
        <span>From</span>
        <select className={select} value={current.from} onChange={(e) => pickSource(e.target.value)} aria-label="Convert from">
          {sources.map((f) => (
            <option key={f} value={f}>
              {labels[f]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={() => reverse && go(reverse.slug)}
        disabled={!reverse}
        title={reverse ? `Switch to ${labels[current.to]} to ${labels[current.from]}` : `${labels[current.to]} to ${labels[current.from]} is not available`}
        aria-label={reverse ? `Reverse: ${labels[current.to]} to ${labels[current.from]}` : "Reverse conversion not available"}
        className={cn(
          "grid size-10 place-items-center rounded-md text-fg-2 transition-colors duration-[120ms]",
          reverse ? "hover:bg-sunken hover:text-fg" : "cursor-not-allowed text-disabled",
        )}
      >
        <ArrowLeftRight size={16} aria-hidden="true" />
      </button>
      <label className="flex items-center gap-2 text-sm text-fg-2">
        <span>To</span>
        <select className={select} value={current.to} onChange={(e) => pickTarget(e.target.value)} aria-label="Convert to">
          {targets.map((f) => (
            <option key={f} value={f}>
              {labels[f]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
