"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { report } from "@/lib/monitoring";

/** The converter itself failed to render. Shown inside its frame; the page around it keeps working. */
export default function EmbedError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    report("app_error", error);
  }, [error]);
  return (
    <div role="alert" className="rounded-xl border border-line bg-surface p-6 text-center">
      <p className="font-semibold text-fg">The converter stopped working</p>
      <p className="mt-1 text-meta text-fg-2">Your files stayed on this device. Reload the converter to start again.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button variant="primary" onClick={() => location.reload()}>
          Reload the converter
        </Button>
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </div>
  );
}
