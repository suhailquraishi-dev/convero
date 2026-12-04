import { Eyebrow, Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { Faq, HOME_FAQ, HowItWorks } from "@/components/Sections";
import { ToolDirectory } from "@/components/ToolDirectory";
import { Workspace } from "@/components/workspace/Workspace";
import { AVAILABLE_TOOLS, getTool, POPULAR } from "@/lib/registry";

export default function Home() {
  const popular = POPULAR.slice(0, 6).map((s) => getTool(s)!);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <Hero
        eyebrow={<Eyebrow tag="Private">Files are converted on your device</Eyebrow>}
        title="Convert any file, right in your browser."
        subtitle={`Images, PDFs, audio and data. ${AVAILABLE_TOOLS.length} tools that run on your device, with no sign-up and no uploads.`}
        links={popular.map((t) => ({ href: `/${t.slug}`, label: t.title }))}
      >
        <div id="converter">
          <Workspace />
        </div>
      </Hero>

      <main id="main" className="mx-auto w-full max-w-[1200px] space-y-20 px-4 pb-20 pt-6 md:px-8">
        <section aria-labelledby="all-tools">
          <div className="mb-6 max-w-2xl">
            <h2 id="all-tools" className="text-[28px] font-medium leading-[1.2] tracking-[-0.02em]">
              Every conversion, in one place
            </h2>
            <p className="mt-2 text-[15px] leading-6 text-fg-2">Pick a tool for a page with options made for it, or drop files above and choose an output per file.</p>
          </div>
          <ToolDirectory />
        </section>

        <HowItWorks />

        <Faq items={HOME_FAQ} />
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
    </>
  );
}
