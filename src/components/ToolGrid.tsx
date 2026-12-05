"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRecent } from "@/lib/recent";
import { getTool, Tool, toolIconFormat } from "@/lib/registry";
import { FileIcon } from "./FileIcon";
import { useFavourites } from "./FavouriteButton";
import { SectionHeading } from "./Sections";

/** First sentence of a description: cards carry one line, the tool page says the rest. */
export function summary(t: Tool) {
  const first = t.description.split(/(?<=\.)\s/)[0];
  return first.replace(/ in your browser\.$/, ".");
}

/** Compact tool cards: icon, name and one line. */
export function ToolGrid({ tools }: { tools: Tool[] }) {
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {tools.map((t) => (
        <li key={t.slug} className="min-w-0">
          <Link href={`/${t.slug}`} className="flex h-full min-h-16 items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 transition-colors duration-[120ms] hover:border-line-strong hover:bg-sunken">
            <FileIcon format={toolIconFormat(t)} size={32} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-fg">{t.title}</span>
              <span className="block truncate text-meta text-fg-3">{summary(t)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Favourites and recently used tools on this device. Renders nothing until there are some. */
export function YourTools() {
  const favourites = useFavourites();
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    const read = () => setRecent(getRecent());
    read();
    window.addEventListener("convero:recent", read);
    return () => window.removeEventListener("convero:recent", read);
  }, []);
  const tools = [...new Set([...favourites, ...recent])]
    .map(getTool)
    .filter((t): t is Tool => !!t && t.status === "available")
    .slice(0, 8);
  if (!tools.length) return null;
  return (
    <section aria-labelledby="yours-title">
      <SectionHeading
        id="yours-title"
        title={favourites.length ? "Your tools" : "Recently used"}
        description={favourites.length ? "Favourites first, then recently used. Saved on this device only." : "Saved on this device only."}
      />
      <ToolGrid tools={tools} />
    </section>
  );
}
