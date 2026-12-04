"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { CATEGORIES, Category } from "@/lib/formats";
import { TOOLS } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";
import { searchTools } from "./CommandPalette";

/** Every tool in the registry, grouped by category, with search and filter. */
export function ToolDirectory({ only, headingLevel = 3 }: { only?: Category; headingLevel?: 2 | 3 }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Category | "all">(only ?? "all");
  const H = headingLevel === 2 ? "h2" : "h3";

  const matches = useMemo(() => new Set(searchTools(query, TOOLS).map((t) => t.slug)), [query]);
  const groups = CATEGORIES.filter((c) => (filter === "all" ? true : c.id === filter))
    .map((c) => ({ ...c, tools: TOOLS.filter((t) => t.category === c.id && matches.has(t.slug)) }))
    .filter((g) => g.tools.length);
  const total = groups.reduce((n, g) => n + g.tools.length, 0);
  const available = groups.reduce((n, g) => n + g.tools.filter((t) => t.status === "available").length, 0);

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative block md:w-80">
          <span className="sr-only">Filter tools</span>
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by format or tool"
            className="h-11 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-[15px] placeholder:text-fg-3 hover:border-line-strong"
          />
        </label>
        {!only && (
          <div role="group" aria-label="Category" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 md:pb-0">
            {[{ id: "all" as const, label: "All" }, ...CATEGORIES].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={filter === c.id}
                onClick={() => setFilter(c.id)}
                className={cn(
                  "h-11 shrink-0 rounded-full px-4 text-[14px] font-medium transition-colors",
                  filter === c.id ? "bg-fg text-white" : "border border-line bg-surface text-fg-2 hover:text-fg",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <p className="tabular text-[13px] text-fg-3 md:ml-auto" aria-live="polite">
          {available} ready · {total - available} coming soon
        </p>
      </div>

      {groups.length === 0 && <p className="mt-10 text-center text-[15px] text-fg-2">No tools match &ldquo;{query}&rdquo;. Try a format like PNG or PDF.</p>}

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`cat-${g.id}`} className="rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-sunken text-fg">
                <CategoryIcon category={g.id} />
              </span>
              <div className="min-w-0 flex-1">
                <H id={`cat-${g.id}`} className="text-[18px] font-semibold leading-7">
                  {g.label}
                </H>
                <p className="text-[14px] leading-5 text-fg-2">{g.blurb}</p>
              </div>
              {!only && (
                <Link href={`/tools/${g.id}`} className="hidden shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium text-fg-2 hover:bg-sunken hover:text-fg sm:inline-flex">
                  View <ArrowRight size={14} aria-hidden="true" />
                  <span className="sr-only">{g.label} tools</span>
                </Link>
              )}
            </div>
            <ul className="mt-5 flex flex-wrap gap-2">
              {g.tools.map((t) =>
                t.status === "available" ? (
                  <li key={t.slug}>
                    <Link
                      href={`/${t.slug}`}
                      className="inline-flex h-9 items-center rounded-full border border-line bg-surface px-3.5 text-[14px] font-medium text-fg transition-colors hover:border-fg hover:bg-fg hover:text-white"
                    >
                      {t.title}
                    </Link>
                  </li>
                ) : (
                  <li key={t.slug}>
                    <span className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-full border border-dashed border-line-strong px-3.5 text-[14px] text-fg-3" aria-disabled="true">
                      {t.title}
                      <span className="rounded-full bg-sunken px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-fg-2">Soon</span>
                    </span>
                  </li>
                ),
              )}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
