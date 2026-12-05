"use client";

import { useSyncExternalStore } from "react";
import { Star } from "lucide-react";
import { getFavourites, onFavourites, toggleFavourite } from "@/lib/favourites";
import { cn } from "@/lib/utils";

const empty: string[] = [];
let cache: { raw: string; list: string[] } = { raw: "", list: empty };

/** The favourite slugs on this device; an empty list on the server and before hydration. */
export function useFavourites(): string[] {
  return useSyncExternalStore(
    onFavourites,
    () => {
      const list = getFavourites();
      const raw = list.join(",");
      if (raw !== cache.raw) cache = { raw, list };
      return cache.list;
    },
    () => empty,
  );
}

/** Star toggle for a tool. "icon" is a 32 px square for lists; "button" shows a label. */
export function FavouriteButton({ slug, title, variant = "icon", className }: { slug: string; title: string; variant?: "icon" | "button"; className?: string }) {
  const on = useFavourites().includes(slug);
  const label = on ? `Remove ${title} from favourites` : `Add ${title} to favourites`;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={variant === "icon" ? label : undefined}
      title={variant === "icon" ? label : undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavourite(slug);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md text-fg-3 transition-colors duration-[120ms] hover:bg-sunken hover:text-fg",
        variant === "icon" ? "size-8" : "h-9 min-w-9 px-2.5 text-sm font-semibold text-fg-2 sm:px-3",
        on && "text-warn hover:text-warn",
        className,
      )}
    >
      <Star size={16} className={cn(on && "fill-current")} aria-hidden="true" />
      {variant === "button" && <span className="max-sm:sr-only">{on ? "Favourite" : "Add to favourites"}</span>}
    </button>
  );
}
