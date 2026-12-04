"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { defaultSettings, Settings, Tool } from "@/lib/registry";
import { SettingsFields } from "./SettingsFields";

/** Accessible modal on desktop, bottom sheet on mobile. */
export function SettingsDialog({
  tool,
  fileName,
  initial,
  sameToolCount,
  onApply,
  onClose,
}: {
  tool: Tool;
  fileName: string;
  initial: Settings;
  sameToolCount: number;
  onApply: (settings: Settings, applyToAll: boolean) => void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Settings>(initial);
  const [applyAll, setApplyAll] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restore.current = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, select, button")?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      restore.current?.focus?.();
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    }
    if (e.key === "Tab" && ref.current) {
      const els = [...ref.current.querySelectorAll<HTMLElement>("button, input, select, [tabindex]:not([tabindex='-1'])")].filter((el) => !el.hasAttribute("disabled"));
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onKeyDown={onKeyDown}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-panel bg-surface shadow-pop animate-sheet-in sm:rounded-panel"
      >
        <div className="flex items-start gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 id="settings-title" className="text-[18px] font-semibold leading-7">
              {tool.title} options
            </h2>
            <p className="truncate text-[13px] text-fg-3" title={fileName}>
              {fileName}
            </p>
          </div>
          <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full text-fg-2 hover:bg-sunken" aria-label="Close options">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          <SettingsFields defs={tool.settings} values={values} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
          {sameToolCount > 1 && (
            <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 rounded-control bg-sunken px-3 text-[14px]">
              <input type="checkbox" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} className="size-5 accent-[var(--color-accent)]" />
              Apply to all {sameToolCount} files using {tool.title}
            </label>
          )}
        </div>
        <div className="flex items-center gap-3 border-t border-line px-5 py-4 sm:px-6">
          <button type="button" onClick={() => setValues({ ...defaultSettings(tool), ...(tool.preset ?? {}) })} className="h-11 rounded-full px-4 text-[14px] font-medium text-fg-2 hover:bg-sunken">
            Reset
          </button>
          <div className="flex-1" />
          <button type="button" onClick={onClose} className="h-11 rounded-full border border-line px-5 text-[14px] font-medium hover:bg-sunken">
            Cancel
          </button>
          <button type="button" onClick={() => onApply(values, applyAll)} className="h-11 rounded-full bg-fg px-5 text-[14px] font-medium text-white hover:bg-ink-3">
            Save options
          </button>
        </div>
      </div>
    </div>
  );
}
