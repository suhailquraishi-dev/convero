"use client";

import { track } from "@/lib/analytics";
import { CONTACT_EMAIL, toolRequestHref } from "@/lib/site";
import { cn } from "@/lib/utils";

/** A quiet way to ask for a missing tool. No file is needed or sent; the visitor writes the request. */
export function RequestToolLink({ query, className }: { query?: string; className?: string }) {
  return (
    <a
      href={toolRequestHref(query)}
      target={CONTACT_EMAIL ? undefined : "_blank"}
      rel="noopener"
      onClick={() => track("tool_requested", { queryLength: query?.trim().length })}
      className={cn("rounded-sm font-semibold text-fg underline underline-offset-2 hover:text-brand", className)}
    >
      Request a tool
    </a>
  );
}
