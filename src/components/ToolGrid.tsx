"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRecent } from "@/lib/recent";
import { getTool, Tool } from "@/lib/registry";
import { FileIcon } from "./FileIcon";
import { toolIconFormat } from "./ToolDirectory";
import { SectionHeading } from "./Sections";

/** Compact tool cards: icon, name and one line of description. */
export function ToolGrid({ tools }: { tools: Tool[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tools.map((t) => (
        <li key={t.slug}>
          <Link href={`/${t.slug}`} className="flex h-full items-start gap-3 rounded-lg border border-line bg-surface p-4 transition-colors duration-[120ms] hover:border-line-strong hover:bg-sunken">
            <FileIcon format={toolIconFormat(t)} size={32} />
            <span className="min-w-0">
              <span className="block text-body font-semibold text-fg">{t.title}</span>
              <span className="mt-0.5 line-clamp-2 block text-meta text-fg-2">{t.description}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Tools used on this device. Renders nothing until there is history. */
export function RecentTools() {
  const [recent, setRecent] = useState<Tool[]>([]);
  useEffect(() => {
    const read = () => setRecent(getRecent().map(getTool).filter((t): t is Tool => !!t && t.status === "available").slice(0, 4));
    read();
    window.addEventListener("convero:recent", read);
    return () => window.removeEventListener("convero:recent", read);
  }, []);
  if (!recent.length) return null;
  return (
    <section aria-labelledby="recent-title">
      <SectionHeading id="recent-title" title="Recently used" description="Saved on this device only." />
      <ToolGrid tools={recent} />
    </section>
  );
}
