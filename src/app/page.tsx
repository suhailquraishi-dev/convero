import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { PageShell } from "@/components/Hero";
import {
  Faq,
  HOME_FAQ,
  HowItWorks,
  Privacy,
  SectionHeading,
} from "@/components/Sections";
import { ToolGrid, YourTools } from "@/components/ToolGrid";
import { AdSlot } from "@/components/AdSlot";
import { FileIcon, CATEGORY_FORMAT } from "@/components/FileIcon";
import { EmbeddedWorkspace } from "@/components/EmbeddedWorkspace";
import { HeroConversionAnimation } from "@/components/hero/HeroConversionAnimation";
import { CATEGORIES } from "@/lib/formats";
import { organizationLd, websiteLd } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";
import {
  AVAILABLE_TOOLS,
  getTool,
  POPULAR,
  toolsForCategory,
} from "@/lib/registry";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** One quiet line under the uploader: what is true for every tool on the site. */
function HeroTrust() {
  const items = ["No uploads", "No sign-up"];
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-meta text-fg-2 lg:justify-start">
      {items.map((t, i) => (
        <li key={t} className="inline-flex items-center gap-2">
          {i > 0 && (
            <span aria-hidden="true" className="text-fg-3">
              ·
            </span>
          )}
          {i === 0 && <Lock size={14} aria-hidden="true" className="text-fg-3" />}
          {t}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const popular = POPULAR.slice(0, 8).map((s) => getTool(s)!);
  const categories = CATEGORIES.map((c) => ({
    ...c,
    count: toolsForCategory(c.id).filter((t) => t.status === "available")
      .length,
  })).filter((c) => c.count > 0);
  // One graph: who runs the site, the site itself, and the questions answered on this page.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@graph": [organizationLd(), websiteLd(), { "@type": "FAQPage", "@id": `${SITE_URL}/#faq`,
    mainEntity: HOME_FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })) }],
  };
  return (
    <PageShell>
      <section aria-labelledby="home-title" className="border-b border-line bg-sunken">
        <div className="container-page grid gap-x-10 pb-8 pt-6 [grid-template-areas:'text'_'upload'_'trust'_'anim'] md:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pb-10 lg:pt-8 lg:[grid-template-areas:'text_anim'_'upload_upload'_'trust_trust']">
          <div className="text-center [grid-area:text] lg:self-center lg:py-4 lg:text-left">
            <h1
              id="home-title"
              className="text-balance text-hero-sm text-fg sm:text-hero-md lg:text-hero"
            >
              Any file. <span className="lg:block">The right format.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-[34rem] text-lead-sm text-fg-2 sm:text-lead lg:mx-0">
              Convert, compress and edit images, PDFs, audio and more, directly in your browser.
            </p>
          </div>
          <HeroConversionAnimation className="mt-8 [grid-area:anim] lg:mt-0 lg:self-center" />
          <div id="converter" className="mt-6 min-w-0 [grid-area:upload] lg:mt-8">
            <EmbeddedWorkspace title="File converter" />
          </div>
          <div className="mt-4 [grid-area:trust]">
            <HeroTrust />
          </div>
        </div>
      </section>

      <div className="container-page space-y-12 py-10 md:space-y-16 md:py-12">
        <YourTools />

        <section aria-labelledby="popular-title">
          <SectionHeading
            id="popular-title"
            title="Popular tools"
            action={
              <Link
                href="/tools"
                className="rounded-sm text-sm font-semibold text-fg-2 hover:text-fg hover:underline"
              >
                All {AVAILABLE_TOOLS.length} tools
              </Link>
            }
          />
          <ToolGrid tools={popular} />
        </section>

        <section aria-labelledby="browse-title">
          <SectionHeading id="browse-title" title="Browse by category" />
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/tools/${c.id}`}
                  className="flex h-full items-center gap-3 rounded-lg border border-line px-4 py-3.5 transition-colors duration-[120ms] hover:border-line-strong hover:bg-sunken"
                >
                  <FileIcon format={CATEGORY_FORMAT[c.id]} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-body font-semibold text-fg">{c.label}</span>
                      <span className="tabular text-meta text-fg-3">
                        {c.count} {c.count === 1 ? "tool" : "tools"}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-meta text-fg-3">
                      {c.blurb}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <AdSlot id="home-mid" />

        <Privacy />
        <HowItWorks />
        <Faq items={HOME_FAQ} />
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
    </PageShell>
  );
}
