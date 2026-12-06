"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = "success" | "error" | "info";
interface Toast {
  id: number;
  message: string;
  kind: Kind;
}

const ToastContext = createContext<(message: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

let next = 1;

/** Small, polite notifications for downloads, copies and similar feedback. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const push = useCallback((message: string, kind: Kind = "success") => {
    const id = next++;
    setToasts((t) => [...t.slice(-2), { id, message, kind }]);
    setTimeout(() => dismiss(id), 3200);
  }, []);
  const Icon = { success: CircleCheck, error: CircleAlert, info: Info };
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div role="status" aria-live="polite" className="vv-toasts pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => {
          const I = Icon[t.kind];
          return (
            <div key={t.id} className="dark-surface pointer-events-none flex max-w-md items-center gap-3 rounded-lg bg-ink py-2.5 pl-3.5 pr-2 text-sm text-on-dark shadow-pop animate-sheet-in">
              <I size={16} className={cn(t.kind === "success" && "text-success-on-dark", t.kind === "error" && "text-danger-on-dark", t.kind === "info" && "text-on-dark-2")} aria-hidden="true" />
              <span className="min-w-0 truncate">{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} className="pointer-events-auto grid size-7 place-items-center rounded-md text-on-dark-2 hover:bg-white/10 hover:text-on-dark" aria-label="Dismiss">
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
