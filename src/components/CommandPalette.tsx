"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, CornerDownLeft, Search } from "lucide-react";
import { CATEGORIES, FORMATS } from "@/lib/formats";
import { AVAILABLE_TOOLS, getTool, Tool, toolIconFormat } from "@/lib/registry";
import { getRecent } from "@/lib/recent";
import { cn } from "@/lib/utils";
import { FileIcon } from "./FileIcon";

const PaletteContext = createContext<{ open: () => void }>({ open: () => {} });
export const useCommandPalette = () => useContext(PaletteContext);

/** Words people use for the same thing. Each maps to terms found in tool data. */
const SYNONYMS: Record<string, string> = {
  jpeg: "jpg",
  tif: "tiff",
  photo: "image",
  photos: "image",
  picture: "image",
  pictures: "image",
  pic: "image",
  img: "image",
  shrink: "compress",
  smaller: "compress",
  reduce: "compress",
  optimise: "compress",
  optimize: "compress",
  minify: "compress",
  join: "merge",
  combine: "merge",
  scale: "resize",
  enlarge: "resize",
  dimensions: "resize",
  cut: "trim",
  clip: "trim",
  sound: "audio",
  music: "audio",
  song: "audio",
  unzip: "extract zip",
  decompress: "extract zip",
  archive: "zip",
  beautify: "format",
  prettify: "format",
  pretty: "format",
  turn: "rotate",
  spreadsheet: "csv",
  exif: "metadata",
};
const STOP = new Set(["to", "into", "in", "as", "from", "convert", "converter", "file", "files", "online", "free", "a", "the", "my", "for"]);

function normalise(term: string) {
  const t = term.replace(/^\./, "");
  return SYNONYMS[t] ?? t;
}

/**
 * Search tools by name, extension, format name, action or category. Understands
 * pairs like "png to jpg" or "jpeg webp" (input then output), and common synonyms.
 */
export function searchTools(query: string, list: Tool[] = AVAILABLE_TOOLS) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const raw = q.split(/[\s,]+/).filter(Boolean);
  const pairIdx = raw.findIndex((w) => w === "to" || w === "into");
  const terms = raw.filter((w) => !STOP.has(w)).flatMap((w) => normalise(w).split(" "));
  if (!terms.length) return list;
  const isFormat = (w: string) => !!FORMATS[w];
  // Explicit "x to y", or two bare formats in a row.
  let pair: [string, string] | null = null;
  if (pairIdx > 0 && raw[pairIdx + 1]) pair = [normalise(raw[pairIdx - 1]), normalise(raw[pairIdx + 1])];
  else if (terms.length === 2 && isFormat(terms[0]) && isFormat(terms[1])) pair = [terms[0], terms[1]];

  return list
    .map((t) => {
      const words = [
        t.title,
        t.action,
        t.slug.replace(/-/g, " "),
        t.category,
        CATEGORIES.find((c) => c.id === t.category)?.label,
        t.description,
        ...t.inputs.flatMap((f) => [f, FORMATS[f]?.label, FORMATS[f]?.name, ...(FORMATS[f]?.extensions ?? [])]),
        t.output,
        FORMATS[t.output]?.label,
        FORMATS[t.output]?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      let score = 0;
      if (pair) {
        const [from, to] = pair;
        const fromOk = t.inputs.includes(from) || t.inputs.includes("any");
        const toOk = t.output === to || (t.output === "same" && from === to);
        if (fromOk && toOk) score += 100;
        else if (fromOk || toOk) score += 10;
        else return null;
      } else if (!terms.every((term) => words.includes(term))) return null;
      const title = t.title.toLowerCase();
      if (title === q) score += 60;
      if (title.startsWith(terms[0])) score += 20;
      if (terms.every((term) => title.includes(term))) score += 15;
      if (t.inputs.includes(terms[0])) score += 5;
      return { t, score };
    })
    .filter((x): x is { t: Tool; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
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
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 px-4 pt-[12vh] animate-fade-in" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search tools"
        className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-pop animate-pop-in"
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
            placeholder="Try “png to jpg”, “shrink photo” or “merge pdf”"
            className="h-14 flex-1 bg-transparent text-body outline-none placeholder:text-fg-3"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={results[active] ? `palette-${results[active].slug}` : undefined}
          />
          <kbd className="rounded-sm border border-line px-1.5 py-0.5 font-sans text-meta text-fg-3">Esc</kbd>
        </div>
        <ul id="palette-results" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {!query.trim() && recent.length > 0 && <li className="px-3 pb-1 pt-2 text-meta font-semibold text-fg-3" role="presentation">Recent, then all tools</li>}
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-fg-3">No tools match &ldquo;{query}&rdquo;. Try a format such as PNG or PDF.</li>}
          {results.map((t, i) => (
            <li
              key={t.slug}
              id={`palette-${t.slug}`}
              data-index={i}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(t)}
              className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm", i === active ? "bg-sunken" : "")}
            >
              <FileIcon format={toolIconFormat(t)} size={28} />
              <span className="min-w-0 flex-1">
                <span className="font-semibold text-fg">{t.title}</span>
                <span className="ml-2 text-fg-3">{CATEGORIES.find((c) => c.id === t.category)?.label}</span>
              </span>
              {recent.includes(t) && !query && <Clock size={14} className="text-fg-3" aria-label="Recent" />}
              {i === active && <CornerDownLeft size={14} className="text-fg-3" aria-hidden="true" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
