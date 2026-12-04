import type { Metadata } from "next";
import { Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { ToolDirectory } from "@/components/ToolDirectory";
import { AVAILABLE_TOOLS, TOOLS } from "@/lib/registry";

export const metadata: Metadata = {
  title: "All tools",
  description: "Every Convero tool for images, PDFs, audio, data and archives, in one searchable list.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return (
    <>
      <Hero title="All tools" subtitle={`${AVAILABLE_TOOLS.length} tools ready to use in your browser, ${TOOLS.length - AVAILABLE_TOOLS.length} more on the way.`} />
      <main id="main" className="mx-auto w-full max-w-[1200px] px-4 pb-20 md:px-8">
        <ToolDirectory headingLevel={2} />
      </main>
      <Footer />
    </>
  );
}
