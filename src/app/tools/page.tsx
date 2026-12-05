import type { Metadata } from "next";
import { PageIntro, PageShell } from "@/components/Hero";
import { Roadmap, ToolDirectory } from "@/components/ToolDirectory";
import { AVAILABLE_TOOLS } from "@/lib/registry";

export const metadata: Metadata = {
  title: "All tools",
  description: "Every Convero tool for images, PDFs, audio, data and archives, in one searchable list.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return (
    <PageShell>
      <PageIntro title="All tools" description={`${AVAILABLE_TOOLS.length} tools that run in your browser. Filter by format, or press Ctrl K to search from anywhere.`} />
      <div className="container-page pb-20">
        <ToolDirectory headingLevel={2} />
        <Roadmap />
      </div>
    </PageShell>
  );
}
