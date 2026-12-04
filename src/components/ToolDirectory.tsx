"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { CATEGORIES, Category } from "@/lib/formats";
import { TOOLS, Tool } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { FileIcon } from "./FileIcon";
import { searchTools } from "./CommandPalette";

/** Icon format for a tool: the output when it has one, else the first input. */
export function toolIconFormat(t: Tool) {
  return t.output === "same" || t.output === "any" ? (t.inputs[0] === "any" ? "zip" : t.inputs[0]) : t.output;
}

/** All tools grouped by category as compact, scannable lists. Planned tools sit in one quiet line per group. */
export function ToolDirectory({ only, headingLevel = 3 }: { only?: Category; headingLevel?: 2 | 3 }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Category | "all">(only ?? "all");
  const H = headingLevel === 2 ? "h2" : "h3";

  const matches = useMemo(() => new Set(searchTools(query, TOOLS).map((t) => t.slug)), [query]);
  const groups = CATEGORIES.filter((c) => (filter === "all" ? true : c.id === filter))
    .map((c) => {
      const list = TOOLS.filter((t) => t.category === c.id && matches.has(t.slug));
      return { ...c, ready: list.filter((t) => t.status === "available"), planned: list.filter((t) => t.status !== "available") };
    })
    .filter((g) => g.ready.length || g.planned.length)
    // Categories with working tools first.
    .sort((a, b) => Number(b.ready.length > 0) - Number(a.ready.length > 0));
  const ready = groups.reduce((n, g) => n + g.ready.length, 0);

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative block md:w-80">
          <span className="sr-only">Filter tools</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by format or tool"
            className="h-11 w-full rounded-md border border-line-strong bg-surface pl-9 pr-3 text-body placeholder:text-fg-3 hover:border-fg/30"
          />
        </label>
        {!only && (
          <div role="group" aria-label="Category" className="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
            {[{ id: "all" as const, label: "All" }, ...CATEGORIES].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={filter === c.id}
                onClick={() => setFilter(c.id)}
                className={cn(
                  "h-11 shrink-0 rounded-md px-3 text-sm font-semibold transition-colors duration-[120ms]",
                  filter === c.id ? "bg-ink text-white" : "text-fg-2 hover:bg-sunken hover:text-fg",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <p className="tabular text-meta text-fg-3 md:ml-auto" aria-live="polite">
          {ready} {ready === 1 ? "tool" : "tools"}
        </p>
      </div>

      {groups.length === 0 && <p className="mt-10 text-center text-body text-fg-2">No tools match &ldquo;{query}&rdquo;. Try a format like PNG or PDF.</p>}

      <div className="mt-6 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`cat-${g.id}`} className={cn(only && "md:col-span-2 lg:col-span-3")}>
            <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
              <H id={`cat-${g.id}`} className="text-h3 text-fg">
                {g.label}
              </H>
              {!only && g.ready.length > 0 && (
                <Link href={`/tools/${g.id}`} className="inline-flex items-center gap-1 rounded-sm text-meta font-semibold text-fg-2 hover:text-fg">
                  View all <ArrowRight size={14} aria-hidden="true" />
                  <span className="sr-only">{g.label} tools</span>
                </Link>
              )}
            </div>
            {g.ready.length > 0 ? (
              <ul className={cn("mt-1", only && "grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3")}>
                {g.ready.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/${t.slug}`} className="group -mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-[120ms] hover:bg-sunken">
                      <FileIcon format={toolIconFormat(t)} size={24} />
                      <span className="flex-1 text-sm font-semibold text-fg">{t.title}</span>
                      <ArrowRight size={14} className="text-fg-3 opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-fg-2">Not available yet.</p>
            )}
            {g.planned.length > 0 && (
              <p className="mt-3 text-meta text-fg-3">
                <span className="font-semibold">Planned:</span> {g.planned.map((t) => t.title).join(", ")}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
