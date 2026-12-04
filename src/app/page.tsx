import Link from "next/link";
import { Lock } from "lucide-react";
import { PageShell } from "@/components/Hero";
import { Faq, HOME_FAQ, HowItWorks, Privacy, SectionHeading } from "@/components/Sections";
import { RecentTools, ToolGrid } from "@/components/ToolGrid";
import { FileIcon, CATEGORY_FORMAT } from "@/components/FileIcon";
import { Workspace } from "@/components/workspace/Workspace";
import { CATEGORIES } from "@/lib/formats";
import { AVAILABLE_TOOLS, getTool, POPULAR, toolsForCategory } from "@/lib/registry";

export default function Home() {
  const popular = POPULAR.slice(0, 8).map((s) => getTool(s)!);
  const categories = CATEGORIES.map((c) => ({ ...c, count: toolsForCategory(c.id).filter((t) => t.status === "available").length })).filter((c) => c.count > 0);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <PageShell>
      <section aria-labelledby="home-title" className="border-b border-line bg-sunken">
        <div className="container-page grid gap-8 py-10 md:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-12">
          <div>
            <h1 id="home-title" className="text-display-sm text-fg md:text-display">
              Convert files. Without complications.
            </h1>
            <p className="mt-4 max-w-[46ch] text-body text-fg-2 md:text-[1.0625rem] md:leading-7">
              Convert, compress and edit images, PDFs, audio and data files in one place. {AVAILABLE_TOOLS.length} tools, no sign-up.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-fg">
              <Lock size={16} className="text-brand" aria-hidden="true" /> Processed on your device. Nothing is uploaded.
            </p>
          </div>
          <div id="converter">
            <Workspace />
          </div>
        </div>
      </section>

      <div className="container-page space-y-16 py-14 md:space-y-20 md:py-20">
        <section aria-labelledby="popular-title">
          <SectionHeading
            id="popular-title"
            title="Popular tools"
            action={
              <Link href="/tools" className="rounded-sm text-sm font-semibold text-fg-2 hover:text-fg hover:underline">
                All {AVAILABLE_TOOLS.length} tools
              </Link>
            }
          />
          <ToolGrid tools={popular} />
        </section>

        <RecentTools />

        <section aria-labelledby="browse-title">
          <SectionHeading id="browse-title" title="Browse by category" />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/tools/${c.id}`} className="flex h-full items-center gap-4 rounded-lg border border-line p-5 transition-colors duration-[120ms] hover:border-line-strong hover:bg-sunken">
                  <FileIcon format={CATEGORY_FORMAT[c.id]} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-h3 text-fg">{c.label}</span>
                      <span className="tabular text-meta text-fg-3">
                        {c.count} {c.count === 1 ? "tool" : "tools"}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm text-fg-2">{c.blurb}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Privacy />
        <HowItWorks />
        <Faq items={HOME_FAQ} />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
    </PageShell>
  );
}
