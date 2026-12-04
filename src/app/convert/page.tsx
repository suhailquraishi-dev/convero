import type { Metadata } from "next";
import { PageIntro, PageShell } from "@/components/Hero";
import { Workspace } from "@/components/workspace/Workspace";

export const metadata: Metadata = {
  title: "Universal converter",
  description: "Drop any supported file and choose an output for each one. Runs in your browser.",
  alternates: { canonical: "/convert" },
};

export default function ConvertPage() {
  return (
    <PageShell>
      <PageIntro title="Universal converter" description="Add files of any supported type. Each one gets its own output and options." />
      <div className="container-page pb-20">
        <div className="max-w-[1040px]">
          <Workspace />
        </div>
      </div>
    </PageShell>
  );
}
