"use client";

import { useEffect, useRef } from "react";
import { Button } from "../ui/button";
import { useEmbedModal } from "./useEmbedModal";

/**
 * A yes or no question in the same style as the options dialog. Used instead of window.confirm,
 * which browsers block inside a cross-origin iframe such as the converter.
 */
export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel }: { title: string; body: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEmbedModal("dialog", onCancel);
  useEffect(() => {
    const restore = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    return () => restore?.focus?.();
  }, []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onCancel();
    }
    if (e.key === "Tab" && ref.current) {
      const els = [...ref.current.querySelectorAll<HTMLElement>("button")];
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
    <div className="vv-cover fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6" onMouseDown={onCancel}>
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        onKeyDown={onKeyDown}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col rounded-t-xl bg-surface shadow-pop animate-sheet-in sm:rounded-xl"
      >
        <div className="px-5 pb-2 pt-5 sm:px-6">
          <h2 id="confirm-title" className="text-h3">
            {title}
          </h2>
          <p id="confirm-body" className="mt-2 text-body text-fg-2">
            {body}
          </p>
        </div>
        <div className="flex items-center justify-end gap-3 px-5 py-4 sm:px-6">
          <Button onClick={onCancel}>Cancel</Button>
          <Button variant="primary" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
