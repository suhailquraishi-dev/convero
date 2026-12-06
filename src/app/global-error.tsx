"use client";

import { useEffect } from "react";
import { report } from "@/lib/monitoring";
import "./globals.css";

/** The root layout itself failed. Replaces the whole document, so it carries its own html and body. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    report("app_error", error);
  }, [error]);
  return (
    <html lang="en" className="antialiased">
      <body className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
        <title>Something went wrong | Convero</title>
        <h1 className="text-2xl font-bold text-fg">Something went wrong</h1>
        <p className="mt-2 max-w-md text-fg-2">Convero hit an error. Your files were never uploaded. Try again, or reload the page.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" className="rounded-btn bg-ink px-5 py-3 font-semibold text-white" onClick={() => retry()}>
            Try again
          </button>
          <button type="button" className="rounded-btn border border-line px-5 py-3 font-semibold text-fg" onClick={() => location.reload()}>
            Reload the page
          </button>
        </div>
      </body>
    </html>
  );
}
