"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { CATEGORIES, Category } from "@/lib/formats";
import { AVAILABLE_TOOLS, LIVE_CATEGORIES, PLANNED_TOOLS, toolIconFormat } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { FileIcon } from "./FileIcon";
import { searchTools } from "./CommandPalette";

/** Working tools grouped by category as compact, scannable lists. Planned tools live in <Roadmap />, never here. */
export function ToolDirectory({ only, headingLevel = 3 }: { only?: Category; headingLevel?: 2 | 3 }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Category | "all">(only ?? "all");
  const H = headingLevel === 2 ? "h2" : "h3";

  const matches = useMemo(() => searchTools(query, AVAILABLE_TOOLS), [query]);
  const groups = LIVE_CATEGORIES.filter((c) => filter === "all" || c.id === filter)
    .map((c) => ({ ...c, tools: matches.filter((t) => t.category === c.id) }))
    .filter((g) => g.tools.length);
  const count = groups.reduce((n, g) => n + g.tools.length, 0);

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-80 lg:shrink-0">
          <span className="sr-only">Filter tools</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try “png to jpg” or “make image smaller”"
            className="h-11 w-full rounded-md border border-line-strong bg-surface pl-9 pr-3 text-body placeholder:text-fg-3 hover:border-fg/30"
          />
        </label>
        {!only && (
          <div role="group" aria-label="Category" className="flex flex-wrap gap-1">
            {[{ id: "all" as const, label: "All" }, ...LIVE_CATEGORIES].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={filter === c.id}
                onClick={() => setFilter(c.id)}
                className={cn(
                  "h-10 shrink-0 rounded-md px-3 text-sm font-semibold transition-colors duration-[120ms]",
                  filter === c.id ? "bg-ink text-white" : "text-fg-2 hover:bg-sunken hover:text-fg",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <p className="tabular text-meta text-fg-3 lg:ml-auto" aria-live="polite">
          {count} {count === 1 ? "tool" : "tools"}
        </p>
      </div>

      {groups.length === 0 && (
        <p className="mt-10 text-center text-body text-fg-2">
          No tool matches &ldquo;{query}&rdquo;. Try a format such as PNG or PDF, or an action such as merge.
        </p>
      )}

      <div className="mt-6 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`cat-${g.id}`} className={cn(only && "md:col-span-2 lg:col-span-3")}>
            <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
              <H id={`cat-${g.id}`} className="text-h3 text-fg">
                {g.label}
              </H>
              {!only && (
                <Link href={`/tools/${g.id}`} className="inline-flex items-center gap-1 rounded-sm text-meta font-semibold text-fg-2 hover:text-fg">
                  View all <ArrowRight size={14} aria-hidden="true" />
                  <span className="sr-only">{g.label} tools</span>
                </Link>
              )}
            </div>
            <ul className={cn("mt-1", only && "grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3")}>
              {g.tools.map((t) => (
                <li key={t.slug}>
                  <Link href={`/${t.slug}`} className="group -mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-[120ms] hover:bg-sunken">
                    <FileIcon format={toolIconFormat(t)} size={24} />
                    <span className="flex-1 text-sm font-semibold text-fg">{t.title}</span>
                    <ArrowRight size={14} className="text-fg-3 opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** What is planned, kept apart from working tools and plainly labelled. Nothing here is a link. */
export function Roadmap({ only }: { only?: Category }) {
  const groups = CATEGORIES.filter((c) => !only || c.id === only)
    .map((c) => ({ ...c, tools: PLANNED_TOOLS.filter((t) => t.category === c.id) }))
    .filter((g) => g.tools.length);
  if (!groups.length) return null;
  return (
    <section aria-labelledby="roadmap" className="mt-20 rounded-lg border border-line bg-sunken p-6 md:p-8">
      <h2 id="roadmap" className="text-h3 text-fg">
        Coming later
      </h2>
      <p className="mt-1 max-w-[60ch] text-sm text-fg-2">
        These are planned and do not work yet. They need engines that cannot run well in a browser today, so they will arrive when they can be done without uploading your files.
      </p>
      <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <div key={g.id}>
            <dt className="text-meta font-semibold uppercase tracking-wide text-fg-3">{g.label}</dt>
            <dd className="mt-1 text-sm text-fg-2">{g.tools.map((t) => t.title).join(", ")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
