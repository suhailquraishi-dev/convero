"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, CornerDownLeft, Search } from "lucide-react";
import { CATEGORIES, FORMATS } from "@/lib/formats";
import { AVAILABLE_TOOLS, getTool, Tool } from "@/lib/registry";
import { getRecent } from "@/lib/recent";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";

const PaletteContext = createContext<{ open: () => void }>({ open: () => {} });
export const useCommandPalette = () => useContext(PaletteContext);

export function searchTools(query: string, list: Tool[] = AVAILABLE_TOOLS) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const terms = q.split(/\s+/);
  return list
    .map((t) => {
      const hay = [t.title, t.slug.replace(/-/g, " "), t.category, ...t.inputs.flatMap((f) => [FORMATS[f]?.label, ...(FORMATS[f]?.extensions ?? [])]), FORMATS[t.output]?.label]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!terms.every((term) => hay.includes(term))) return null;
      const score = t.title.toLowerCase().startsWith(q) ? 0 : t.title.toLowerCase().includes(q) ? 1 : 2;
      return { t, score };
    })
    .filter((x): x is { t: Tool; score: number } => !!x)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.t);
}

export function CommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const restore = useRef<HTMLElement | null>(null);

  const open = useCallback(() => {
    restore.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => restore.current?.focus?.());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen) close();
        else open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, open, close]);

  const value = useMemo(() => ({ open }), [open]);
  return (
    <PaletteContext.Provider value={value}>
      {children}
      {isOpen && <Palette onClose={close} />}
    </PaletteContext.Provider>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recent] = useState(() => getRecent().map(getTool).filter((t): t is Tool => !!t && t.status === "available"));
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    if (!query.trim() && recent.length) {
      const rest = AVAILABLE_TOOLS.filter((t) => !recent.includes(t));
      return [...recent, ...rest];
    }
    return searchTools(query);
  }, [query, recent]);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (t: Tool) => {
    onClose();
    router.push(`/${t.slug}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      go(results[active]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/50 px-4 pt-[12vh] backdrop-blur-sm animate-fade-in" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search tools"
        className="w-full max-w-xl overflow-hidden rounded-card bg-surface shadow-pop animate-sheet-in"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={18} className="text-fg-3" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Search tools, e.g. png to jpg, merge pdf"
            className="h-14 flex-1 bg-transparent text-[16px] outline-none placeholder:text-fg-3"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={results[active] ? `palette-${results[active].slug}` : undefined}
          />
          <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[12px] text-fg-3">Esc</kbd>
        </div>
        <ul id="palette-results" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {!query.trim() && recent.length > 0 && <li className="px-3 pb-1 pt-2 text-[12px] font-medium uppercase tracking-wider text-fg-3" role="presentation">Recent and all tools</li>}
          {results.length === 0 && <li className="px-3 py-8 text-center text-[14px] text-fg-3">No tools match &ldquo;{query}&rdquo;.</li>}
          {results.map((t, i) => (
            <li
              key={t.slug}
              id={`palette-${t.slug}`}
              data-index={i}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(t)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px]", i === active ? "bg-sunken" : "")}
            >
              <span className="grid size-8 place-items-center rounded-lg bg-sunken text-fg-2">
                {recent.includes(t) && !query ? <Clock size={16} aria-hidden="true" /> : <CategoryIcon category={t.category} size={16} />}
              </span>
              <span className="flex-1">
                <span className="font-medium text-fg">{t.title}</span>
                <span className="ml-2 text-fg-3">{CATEGORIES.find((c) => c.id === t.category)?.label}</span>
              </span>
              {i === active && <CornerDownLeft size={14} className="text-fg-3" aria-hidden="true" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
