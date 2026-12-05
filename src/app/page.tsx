import Link from "next/link";
import { Lock, UserRoundCheck, Wrench } from "lucide-react";
import { PageShell } from "@/components/Hero";
import {
  Faq,
  HOME_FAQ,
  HowItWorks,
  Privacy,
  SectionHeading,
} from "@/components/Sections";
import { RecentTools, ToolGrid } from "@/components/ToolGrid";
import { FileIcon, CATEGORY_FORMAT } from "@/components/FileIcon";
import { Workspace } from "@/components/workspace/Workspace";
import { HeroConversionAnimation } from "@/components/hero/HeroConversionAnimation";
import { CATEGORIES } from "@/lib/formats";
import {
  AVAILABLE_TOOLS,
  getTool,
  POPULAR,
  toolIconFormat,
  toolsForCategory,
} from "@/lib/registry";

const SHORTCUTS = [
  "png-to-jpg",
  "compress-image",
  "merge-pdf",
  "pdf-to-jpg",
  "mp3-to-wav",
]
  .map((s) => getTool(s)!)
  .filter((t) => t.status === "available");

/** One quiet line under the uploader: what is true for every tool on the site. */
function HeroTrust({ tools }: { tools: number }) {
  const items = [
    {
      icon: <Lock size={14} aria-hidden="true" />,
      text: "Files stay on your device",
    },
    {
      icon: <UserRoundCheck size={14} aria-hidden="true" />,
      text: "No sign-up",
    },
    { icon: <Wrench size={14} aria-hidden="true" />, text: `${tools} tools` },
  ];
  return (
    <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-meta text-fg-2">
      {items.map((i) => (
        <li key={i.text} className="inline-flex items-center gap-1.5">
          <span className="text-fg-3">{i.icon}</span>
          {i.text}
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
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return (
    <PageShell>
      <section
        aria-labelledby="home-title"
        className="border-b border-line bg-sunken"
      >
        <div className="container-page pb-10 pt-9 md:pb-12 md:pt-12">
          <div className="mx-auto max-w-[840px]">
            <div className="text-center">
              <h1
                id="home-title"
                className="text-balance text-[2.125rem] font-bold leading-[1.05] tracking-[-0.035em] text-fg md:text-[3.375rem]"
              >
                Your files. Transformed.
              </h1>
              <p className="mt-3 text-[15px] leading-6 text-fg-2 md:text-base">
                Convert, compress and edit images, PDFs, audio and data. All in
                your browser.
              </p>
              <p className="sr-only">
                {AVAILABLE_TOOLS.length} tools for images, PDFs, audio, data
                files and ZIP archives. They run on your device, so your files
                are not uploaded, and there is no sign-up.
              </p>
            </div>
            <HeroConversionAnimation className="max-w-[600px] pt-5 md:pt-6" />
            <div id="converter" className="mt-5 min-w-0 md:mt-6">
              <Workspace />
            </div>
            <HeroTrust tools={AVAILABLE_TOOLS.length} />
            <nav
              aria-label="Popular conversions"
              className="mt-4 flex flex-wrap items-center justify-center gap-1.5"
            >
              <span className="mr-1 text-meta text-fg-3">Popular:</span>
              {SHORTCUTS.map((t) => (
                <Link
                  key={t.slug}
                  href={`/${t.slug}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface pl-1.5 pr-3 text-meta font-semibold text-fg-2 transition-colors duration-[120ms] hover:border-line-strong hover:text-fg"
                >
                  <FileIcon format={toolIconFormat(t)} size={20} />
                  {t.title}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <div className="container-page space-y-16 py-14 md:space-y-20 md:py-20">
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

        <RecentTools />

        <section aria-labelledby="browse-title">
          <SectionHeading id="browse-title" title="Browse by category" />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/tools/${c.id}`}
                  className="flex h-full items-center gap-4 rounded-lg border border-line p-5 transition-colors duration-[120ms] hover:border-line-strong hover:bg-sunken"
                >
                  <FileIcon format={CATEGORY_FORMAT[c.id]} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-h3 text-fg">{c.label}</span>
                      <span className="tabular text-meta text-fg-3">
                        {c.count} {c.count === 1 ? "tool" : "tools"}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm text-fg-2">
                      {c.blurb}
                    </span>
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
    </PageShell>
  );
}
