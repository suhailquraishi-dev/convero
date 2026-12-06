"use client";

import { Share2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useToast } from "./ui/toast";

/**
 * Shares the page's own clean address: no settings, files or tracking tags. Phones and tablets get
 * the system share sheet; elsewhere the link is copied. Sits beside the favourite toggle.
 */
export function ShareButton({ path, title, tool, className }: { path: string; title: string; tool?: string; className?: string }) {
  const toast = useToast();
  const share = async () => {
    const url = new URL(path, SITE_URL).href;
    const touch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        track("tool_shared", { tool });
      } catch {
        // Closed without sharing.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
      track("tool_shared", { tool });
    } catch {
      toast(`Copy this link: ${url}`, "info");
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className={cn(
        "inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-semibold text-fg-2 transition-colors duration-[120ms] hover:bg-sunken hover:text-fg sm:px-3",
        className,
      )}
    >
      <Share2 size={16} aria-hidden="true" />
      <span className="max-sm:sr-only">Share</span>
    </button>
  );
}
