"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, CornerDownLeft, Search, Star } from "lucide-react";
import { CATEGORIES, FORMATS } from "@/lib/formats";
import { AVAILABLE_TOOLS, getTool, PLANNED_TOOLS, Tool, toolIconFormat } from "@/lib/registry";
import { getRecent } from "@/lib/recent";
import { PRESETS } from "@/lib/landing";
import { getFavourites } from "@/lib/favourites";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { isEmbedded, toParent } from "@/lib/embed";
import { FileIcon } from "./FileIcon";
import { RequestToolLink } from "./RequestToolLink";

const PaletteContext = createContext<{ open: () => void }>({ open: () => {} });
export const useCommandPalette = () => useContext(PaletteContext);

/**
 * Words people use for the same thing. Each maps to terms found in tool data;
 * "a|b" means either term counts, so "make image smaller" finds compress and resize.
 */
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
  smaller: "compress|resize",
  smallest: "compress",
  lighter: "compress",
  reduce: "compress|resize",
  size: "compress|resize",
  bigger: "resize",
  larger: "resize",
  upscale: "resize",
  downscale: "resize",
  width: "resize",
  height: "resize",
  mirror: "flip",
  straighten: "rotate",
  sideways: "rotate",
  upside: "rotate|flip",
  remove: "delete|remove",
  erase: "delete|remove",
  strip: "remove metadata",
  location: "metadata",
  gps: "metadata",
  privacy: "metadata",
  split: "split|extract",
  separate: "split|extract",
  pages: "pdf",
  page: "pdf",
  text: "text|txt",
  read: "text",
  ocr: "text",
  frame: "crop",
  zipped: "zip",
  folder: "zip",
  bundle: "zip",
  pack: "create zip",
  video: "video|mp4|webm|mov",
  movie: "video|mp4|mov",
  voice: "audio",
  recording: "audio",
  podcast: "audio",
  excel: "csv",
  table: "csv",
  validate: "format",
  tidy: "format",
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
  spreadsheet: "csv",
  exif: "metadata",
  screenshot: "png",
  screenshots: "png",
  transparent: "png",
  transparency: "png",
  vector: "svg",
  logo: "svg",
  icon: "ico",
  favicon: "ico",
  animated: "gif",
  animation: "gif",
  soundtrack: "audio",
  lossless: "png|wav|flac",
  uncompressed: "wav",
  scan: "pdf",
  scanned: "pdf",
  document: "pdf",
  documents: "pdf",
  landscape: "rotate",
  portrait: "rotate",
  flipped: "flip",
  data: "csv|json",
  api: "json",
  iphone: "mov|heic|jpg",
  android: "mp4|jpg",
};
const STOP = new Set([
  "to", "into", "in", "as", "from", "convert", "converter", "converting", "change", "turn", "file", "files", "online", "free",
  "a", "an", "the", "my", "for", "of", "on", "with", "and", "make", "how", "do", "i", "can", "me", "want", "need", "please",
  "tool", "this", "it", "is", "without", "quality", "losing", "fast", "quick", "easy", "way", "best", "get", "out", "of",
  "some", "all", "one", "single", "several", "multiple", "information", "info", "details", "under", "below", "less", "than",
  "max", "maximum", "within", "exactly", "pixels", "px", "kb", "mb",
]);

/** Whole phrases that mean one task, rewritten before the words are read. */
const PHRASES: [RegExp, string][] = [
  [/\b(audio|sound|soundtrack|music)\s+(from|of|out of|off)\s+(a\s+|my\s+|the\s+)?(video|movie|clip|mp4|mov|webm)s?\b/g, "video wav"],
  [/\bextract\s+(the\s+)?(audio|sound)\b/g, "video wav"],
  [/\b(video|mp4|mov|webm)\s+(to|into)\s+(audio|sound)\b/g, "video wav"],
  [/\bmake\s+(an?\s+)?(image|photo|picture|jpg|png)s?\s+smaller\b/g, "compress image"],
  [/\b(under|below|less than|max|maximum|within|to)\s+\d+(\.\d+)?\s*(kb|mb)\b/g, "compress image"],
  [/\b\d{2,5}\s*[x×]\s*\d{2,5}\b/g, "resize image"],
];

/** Every word the search understands, for correcting typos such as "comprss" or "conver". */
let vocabulary: string[] | null = null;
function vocab() {
  vocabulary ??= [
    ...new Set([
      ...Object.keys(SYNONYMS),
      ...Object.keys(FORMATS),
      ...AVAILABLE_TOOLS.flatMap((t) => `${t.title} ${t.action} ${t.slug.replace(/-/g, " ")}`.toLowerCase().split(/[^a-z0-9]+/)),
    ]),
  ].filter((w) => w.length >= 3);
  return vocabulary;
}

/** Edit distance with an early exit once it passes `max`. */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** The closest known word for a misspelt one: one edit for short words, two for long ones. */
function correct(term: string) {
  if (term.length < 4 || SYNONYMS[term] || FORMATS[term] || STOP.has(term)) return term;
  const words = vocab();
  if (words.includes(term)) return term;
  const max = term.length >= 7 ? 2 : 1;
  let best = term;
  let bestD = max + 1;
  for (const w of words) {
    const d = distance(term, w, max);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

function normalise(term: string) {
  const t = correct(term.replace(/^\./, ""));
  if (SYNONYMS[t]) return SYNONYMS[t];
  if (FORMATS[t]) return t;
  // Plurals: "pdfs", "images", "pngs".
  if (t.length > 3 && t.endsWith("s")) {
    const single = t.slice(0, -1);
    if (SYNONYMS[single]) return SYNONYMS[single];
    return single;
  }
  return t;
}

/**
 * Search tools by name, extension, format name, action or category. Understands
 * pairs like "png to jpg" or "jpeg webp" (input then output), and common synonyms.
 */
export function searchTools(query: string, list: Tool[] = AVAILABLE_TOOLS) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const phrased = PHRASES.reduce((acc, [re, to]) => acc.replace(re, to), q);
  // Sizes such as "1080" or "100kb" are settings, not tool names.
  const raw = phrased
    .split(/[\s,]+/)
    .filter((w) => w && !/^\d+(x\d+)?(px|kb|mb|%)?$/.test(w))
    .map((w) => (STOP.has(w) ? w : correct(w)));
  const pairIdx = raw.findIndex((w) => w === "to" || w === "into");
  // Each term is a set of alternatives; a tool must match one of each.
  const groups = raw.filter((w) => !STOP.has(w)).flatMap((w) => normalise(w).split(" ").map((g) => g.split("|")));
  if (!groups.length) return list;
  const terms = groups.map((g) => g[0]);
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
        const [from, to] = pair.map((p) => p.split("|")[0]);
        // A side can be a category ("photo to document": image to PDF) as well as a format.
        const inCat = (f: string, c: string) => !FORMATS[c] && FORMATS[f]?.category === c;
        const fromOk = t.inputs.includes(from) || t.inputs.includes("any") || t.inputs.some((f) => inCat(f, from));
        const toOk = t.output === to || (t.output === "same" && from === to) || inCat(t.output, to);
        if (fromOk && toOk) score += 100;
        else if (fromOk || toOk) score += 10;
        else return null;
      } else if (!groups.every((g) => g.some((term) => words.includes(term)))) return null;
      const title = t.title.toLowerCase();
      if (title === q) score += 60;
      if (title.startsWith(terms[0])) score += 20;
      if (groups.every((g) => g.some((term) => title.includes(term)))) score += 15;
      score += groups.filter((g) => g.some((term) => t.action.toLowerCase().includes(term))).length * 8;
      if (t.inputs.includes(terms[0])) score += 5;
      return { t, score };
    })
    .filter((x): x is { t: Tool; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.t);
}

export interface Shortcut {
  title: string;
  href: string;
  tool: Tool;
}

/**
 * Searches that carry a value ("photo under 100KB", "resize to 1920x1080") open the tool with that
 * value filled in: the published preset when there is one, otherwise the tool with the value in
 * its shareable settings. Ranked above plain tool results.
 */
export function searchShortcuts(query: string): Shortcut[] {
  const q = query.trim().toLowerCase();
  const out: Shortcut[] = [];
  const size = q.match(/(\d+(?:\.\d+)?)\s*(kb|mb)\b/);
  if (size) {
    const kb = Math.round(Number(size[1]) * (size[2] === "mb" ? 1024 : 1));
    const tool = getTool("compress-image");
    if (tool && kb >= 5 && kb <= 50_000) {
      const preset = PRESETS.find((p) => p.base === "compress-image" && p.settings.targetKB === kb);
      const label = kb >= 1024 && kb % 1024 === 0 ? `${kb / 1024} MB` : `${kb} KB`;
      out.push({ title: `Compress image to ${label}`, href: preset ? `/${preset.slug}` : `/compress-image?targetKB=${kb}`, tool });
    }
  }
  const dim = q.match(/\b(\d{2,5})\s*[x×]\s*(\d{2,5})\b/);
  if (dim) {
    const [w, h] = [Number(dim[1]), Number(dim[2])];
    const tool = getTool("resize-image");
    if (tool && w >= 1 && h >= 1 && w <= 16384 && h <= 16384) {
      const preset = PRESETS.find((p) => p.base === "resize-image" && p.settings.width === w && p.settings.height === h);
      out.push({
        title: `Resize image to ${w} × ${h}`,
        href: preset ? `/${preset.slug}` : `/resize-image?resize=dimensions&width=${w}&height=${h}&fit=cover`,
        tool,
      });
    }
  }
  return out;
}

/**
 * When the search names a pair that only a planned tool covers ("pdf to word", "heic to jpg"),
 * say so above the results, so the closest working tools are never mistaken for it.
 */
export function unavailableNote(query: string): string | null {
  const best = searchTools(query, [...AVAILABLE_TOOLS, ...PLANNED_TOOLS])[0];
  if (!best || best.status === "available") return null;
  return `${best.title} is not available yet: it needs an engine that runs in your browser without uploading files. These tools are the closest that work today.`;
}

/** What to say when nothing matches: name a planned tool plainly as not available, never as a result. */
export function noMatch(query: string) {
  const planned = searchTools(query, PLANNED_TOOLS)[0];
  if (planned) return `${planned.title} is planned but not available yet. It needs an engine that can run in your browser without uploading files.`;
  return `No tools match \u201c${query}\u201d. Try a format such as PNG or PDF, or an action such as merge.`;
}

export function CommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const restore = useRef<HTMLElement | null>(null);

  const open = useCallback(() => {
    // Inside the converter iframe the search opens on the page around it.
    if (isEmbedded()) return toParent({ t: "palette" });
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
        if (isEmbedded()) return toParent({ t: "palette" });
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
  const [favourites] = useState(() => getFavourites().map(getTool).filter((t): t is Tool => !!t && t.status === "available"));
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // With no query: favourites, then recently used, then everything else, each under a heading.
  const shortcuts = useMemo(() => (query.trim() ? searchShortcuts(query) : []), [query]);
  const sections = useMemo(() => {
    if (query.trim()) return [{ label: "", tools: searchTools(query) }];
    const fav = favourites;
    const rec = recent.filter((t) => !fav.includes(t));
    const rest = AVAILABLE_TOOLS.filter((t) => !fav.includes(t) && !rec.includes(t));
    const list = [
      { label: "Favourites", tools: fav },
      { label: "Recently used", tools: rec },
      { label: fav.length || rec.length ? "All tools" : "", tools: rest },
    ];
    return list.filter((x) => x.tools.length);
  }, [query, recent, favourites]);
  // Value shortcuts ("Compress image to 100 KB") first, then tools.
  type Entry = { key: string; title: string; href: string; tool: Tool };
  const results: Entry[] = useMemo(
    () => [
      ...shortcuts.map((x) => ({ key: x.href, title: x.title, href: x.href, tool: x.tool })),
      ...sections.flatMap((x) => x.tools).map((t) => ({ key: t.slug, title: t.title, href: `/${t.slug}`, tool: t })),
    ],
    [sections, shortcuts],
  );
  // Count searches that find nothing; only the query length is sent, never the words.
  const empty = query.trim().length > 1 && results.length === 0;
  useEffect(() => {
    if (!empty) return;
    const t = setTimeout(() => track("search_no_result", { queryLength: query.trim().length }), 1200);
    return () => clearTimeout(t);
  }, [empty, query]);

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

  const go = (e: Entry) => {
    onClose();
    track("search_selected", { tool: e.tool.slug, position: results.indexOf(e) + 1, queryLength: query.trim().length });
    router.push(e.href);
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
          <Search size={20} className="text-fg-3" aria-hidden="true" />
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
            aria-activedescendant={
              results[active] ? (active < shortcuts.length ? `palette-sc-${active}` : `palette-${results[active].tool.slug}`) : undefined
            }
          />
          <kbd className="rounded-sm border border-line px-1.5 py-0.5 font-sans text-meta text-fg-3">Esc</kbd>
        </div>
        {query.trim() && results.length > 0 && unavailableNote(query) && (
          <p className="border-b border-line bg-sunken px-4 py-2.5 text-meta text-fg-2" role="status">
            {unavailableNote(query)} <RequestToolLink query={query} />
          </p>
        )}
        <ul id="palette-results" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-fg-3">
              {noMatch(query)}
              <span className="mt-2 block">
                Need something else? <RequestToolLink query={query} />
              </span>
            </li>
          )}
          {shortcuts.map((x, i) => (
            <li
              key={x.href}
              id={`palette-sc-${i}`}
              data-index={i}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(results[i])}
              className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm", i === active ? "bg-sunken" : "")}
            >
              <FileIcon format={toolIconFormat(x.tool)} size={28} />
              <span className="min-w-0 flex-1">
                <span className="font-semibold text-fg">{x.title}</span>
                <span className="ml-2 text-fg-3">Preset</span>
              </span>
              {i === active && <CornerDownLeft size={14} className="text-fg-3" aria-hidden="true" />}
            </li>
          ))}
          {sections.map((sec, si) => {
            const offset = shortcuts.length + sections.slice(0, si).reduce((n, x) => n + x.tools.length, 0);
            return [
              sec.label ? (
                <li key={`h-${sec.label}`} className="px-3 pb-1 pt-2 text-meta font-semibold text-fg-3" role="presentation">
                  {sec.label}
                </li>
              ) : null,
              ...sec.tools.map((t, j) => {
                const i = offset + j;
                return (
                  <li
                    key={t.slug}
                    id={`palette-${t.slug}`}
                    data-index={i}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(results[i])}
                    className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm", i === active ? "bg-sunken" : "")}
                  >
                    <FileIcon format={toolIconFormat(t)} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold text-fg">{t.title}</span>
                      <span className="ml-2 text-fg-3">{CATEGORIES.find((c) => c.id === t.category)?.label}</span>
                    </span>
                    {!query && favourites.includes(t) && <Star size={14} className="fill-current text-fg-3" aria-label="Favourite" />}
                    {!query && !favourites.includes(t) && recent.includes(t) && <Clock size={14} className="text-fg-3" aria-label="Recent" />}
                    {i === active && <CornerDownLeft size={14} className="text-fg-3" aria-hidden="true" />}
                  </li>
                );
              }),
            ];
          })}
        </ul>
      </div>
    </div>
  );
}
