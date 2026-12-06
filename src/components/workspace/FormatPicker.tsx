"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, CornerDownRight, Search, X } from "lucide-react";
import { FORMATS } from "@/lib/formats";
import type { Tool } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { FileIcon } from "../FileIcon";
import { isEmbedded } from "@/lib/embed";
import { useEmbedModal } from "./useEmbedModal";

const RECENT_KEY = "convero:recent-picks";

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function pushPick(slug: string) {
  try {
    localStorage.setItem(
      RECENT_KEY,
      JSON.stringify(
        [slug, ...readRecent().filter((s) => s !== slug)].slice(0, 8),
      ),
    );
  } catch {
    // Optional convenience; ignore storage errors.
  }
}

function iconFormat(t: Tool) {
  return t.output === "same" || t.output === "any" ? t.inputs[0] : t.output;
}

function describe(t: Tool) {
  if (t.kind === "convert") return FORMATS[t.output]?.name ?? t.description;
  const first = t.description.split(/(?<=\.)\s/)[0];
  return first.length > 70 ? `${first.slice(0, 68)}…` : first;
}

type Group = { label: string; tools: Tool[] };

/**
 * Searchable output picker. Lists only the tools that accept the file, grouped
 * into recent picks, conversions and edits. A popover on desktop, a bottom
 * sheet below 640 px. Arrow keys move, Enter picks, Escape closes.
 */
export function FormatPicker({
  options,
  value,
  onChange,
  disabled,
  fileName,
  variant = "select",
}: {
  options: Tool[];
  value: string | null;
  onChange: (slug: string) => void;
  disabled?: boolean;
  fileName: string;
  /** "continue" renders a compact button that sends a result on to another tool. */
  variant?: "select" | "continue";
}) {
  const cont = variant === "continue";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const current = options.find((o) => o.slug === value);

  const groups: Group[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (t: Tool) =>
      !q ||
      [
        t.action,
        t.title,
        describe(t),
        FORMATS[t.output]?.label,
        ...(FORMATS[t.output]?.extensions ?? []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    const list = options.filter(match);
    const recentTools = q
      ? []
      : recent
          .map((s) => list.find((t) => t.slug === s))
          .filter((t): t is Tool => !!t)
          .slice(0, 3);
    const rest = list.filter((t) => !recentTools.includes(t));
    return [
      { label: "Recent", tools: recentTools },
      { label: "Convert to", tools: rest.filter((t) => t.kind === "convert") },
      { label: "Edit", tools: rest.filter((t) => t.kind === "edit") },
    ].filter((g) => g.tools.length);
  }, [options, query, recent]);
  const flat = groups.flatMap((g) => g.tools);

  const close = (focus = true) => {
    setOpen(false);
    setQuery("");
    if (focus) triggerRef.current?.focus();
  };

  // On phones the picker is a bottom sheet: inside the converter iframe the page dims around it.
  const sheet = open && typeof window !== "undefined" && window.matchMedia("(max-width: 639.98px)").matches;
  useEmbedModal(sheet ? "sheet" : null, () => close(false));

  const pick = (t: Tool) => {
    pushPick(t.slug);
    onChange(t.slug);
    close();
  };

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    const onDown = (e: MouseEvent) => {
      if (
        !panelRef.current?.contains(e.target as Node) &&
        !triggerRef.current?.contains(e.target as Node)
      )
        close(false);
    };
    document.addEventListener("mousedown", onDown);
    // A click on the page around the converter iframe never reaches this document.
    const onBlur = () => isEmbedded() && close(false);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("blur", onBlur);
    };
  }, [open]);

  useEffect(() => {
    panelRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === "Enter" && flat[active]) {
      e.preventDefault();
      pick(flat[active]);
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  const openPicker = () => {
    const r = readRecent();
    setRecent(r);
    // Start on the selected option.
    setActive(0);
    setOpen(true);
  };

  let index = -1;
  return (
    <div
      className={cn(
        "relative",
        cont ? "shrink-0" : "min-w-0 flex-1 sm:w-52 sm:flex-none",
      )}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={
          cont
            ? `Continue with ${fileName} in another tool`
            : `Output for ${fileName}: ${current ? current.action : "choose"}`
        }
        title={cont ? "Use this result in another tool" : undefined}
        onClick={() => (open ? close() : openPicker())}
        onKeyDown={(e) => {
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) {
            e.preventDefault();
            openPicker();
          }
        }}
        className={cn(
          cont
            ? "inline-flex h-10 items-center justify-center gap-1.5 rounded-btn border bg-surface px-3 text-sm font-semibold text-fg transition-colors duration-[120ms] max-sm:w-10 max-sm:px-0"
            : "flex h-10 w-full items-center gap-2 rounded-md border bg-surface pl-2 pr-2.5 text-left text-sm font-semibold transition-colors duration-[120ms] disabled:cursor-not-allowed disabled:bg-sunken disabled:text-disabled",
          open
            ? "border-brand ring-2 ring-brand/20"
            : "border-line-strong hover:border-fg/30",
        )}
      >
        {cont ? (
          <>
            <CornerDownRight size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Continue</span>
          </>
        ) : (
          <>
            {current ? (
              <FileIcon format={iconFormat(current)} size={24} className="max-[400px]:hidden" />
            ) : null}
            <span className="min-w-0 flex-1 truncate">
              {current ? (
                current.kind === "convert" && !current.action.includes(" ") ? (
                  <>
                    <span className="hidden sm:inline">To </span>
                    {current.action}
                  </>
                ) : (
                  current.action
                )
              ) : (
                "Choose output"
              )}
            </span>
            <ChevronDown
              size={16}
              className={cn(
                "shrink-0 text-fg-3 transition-transform duration-150",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
          </>
        )}
      </button>

      {open && (
        <>
          <div
            className="vv-cover fixed inset-0 z-40 bg-ink/40 animate-fade-in sm:hidden"
            aria-hidden="true"
          />
          <div
            ref={panelRef}
            onKeyDown={onKeyDown}
            role="dialog"
            aria-label={
              cont
                ? `Continue with ${fileName}`
                : `Choose output for ${fileName}`
            }
            className={cn(
              "z-50 flex flex-col overflow-hidden bg-surface shadow-pop",
              "vv-sheet fixed inset-x-0 bottom-0 max-h-[80dvh] rounded-t-xl animate-sheet-in",
              "sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-[calc(100%+6px)] sm:max-h-[min(420px,60vh)] sm:w-80 sm:rounded-lg sm:border sm:border-line sm:animate-pop-in",
            )}
          >
            <div className="flex items-center justify-between px-4 pb-1 pt-4 sm:hidden">
              <p className="text-h3">
                {cont ? "Continue with" : "Choose output"}
              </p>
              <button
                type="button"
                onClick={() => close()}
                className="grid size-11 place-items-center rounded-btn text-fg-2 hover:bg-sunken"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            <div className="border-b border-line p-2">
              <label className="relative block">
                <span className="sr-only">Search outputs</span>
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  placeholder="Search formats and actions"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={`${id}-list`}
                  aria-activedescendant={
                    flat[active] ? `${id}-${flat[active].slug}` : undefined
                  }
                  className="h-11 w-full rounded-md bg-sunken pl-9 pr-3 text-body outline-none placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-brand/30"
                />
              </label>
            </div>
            <div
              id={`${id}-list`}
              role="listbox"
              aria-label="Outputs"
              className="overflow-y-auto overscroll-contain p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
            >
              {flat.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-fg-3">
                  No output matches &ldquo;{query}&rdquo;.
                </p>
              )}
              {groups.map((g) => (
                <div key={g.label} role="group" aria-label={g.label}>
                  <p className="px-2.5 pb-1 pt-2 text-meta font-semibold text-fg-3">
                    {g.label}
                  </p>
                  {g.tools.map((t) => {
                    index += 1;
                    const i = index;
                    const selected = t.slug === value;
                    return (
                      <div
                        key={`${g.label}-${t.slug}`}
                        id={`${id}-${t.slug}`}
                        data-index={i}
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => pick(t)}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2.5 py-1.5",
                          i === active && "bg-sunken",
                        )}
                      >
                        <FileIcon format={iconFormat(t)} size={28} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-fg">
                            {t.action}
                          </span>
                          <span className="block truncate text-meta text-fg-2">
                            {describe(t)}
                          </span>
                        </span>
                        {selected && (
                          <Check
                            size={16}
                            className="shrink-0 text-brand"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
