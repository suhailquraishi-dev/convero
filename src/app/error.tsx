"use client";

import { useEffect } from "react";
import { PageIntro, PageShell } from "@/components/Hero";
import { Button } from "@/components/ui/button";
import { report } from "@/lib/monitoring";

/** A page failed to render. Files never leave the device, so there is nothing to lose by trying again. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    report("app_error", error);
  }, [error]);
  return (
    <PageShell>
      <PageIntro title="Something went wrong" description="This page hit an error. Try again, or reload the page. Your files were never uploaded.">
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="primary" size="lg" onClick={() => retry()}>
            Try again
          </Button>
          <Button size="lg" onClick={() => location.reload()}>
            Reload the page
          </Button>
        </div>
      </PageIntro>
      <div className="pb-20" />
    </PageShell>
  );
}
