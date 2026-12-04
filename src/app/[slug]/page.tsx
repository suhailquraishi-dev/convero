import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Eyebrow, Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { Faq } from "@/components/Sections";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Workspace } from "@/components/workspace/Workspace";
import { CATEGORIES, FORMATS } from "@/lib/formats";
import { AVAILABLE_TOOLS, getTool, Tool } from "@/lib/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return AVAILABLE_TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  return {
    title: `${tool.title} online, free and private`,
    description: tool.description,
    alternates: { canonical: `/${tool.slug}` },
  };
}

function steps(tool: Tool) {
  const inputs = tool.inputs.includes("any") ? "your files" : `your ${tool.inputs.map((f) => FORMATS[f]?.label).slice(0, 3).join(", ")} file${tool.mode === "combine" ? "s" : ""}`;
  return [
    `Add ${inputs} by dropping them on the box above, pasting, or choosing them.`,
    tool.mode === "combine" ? "Put the files in the order you want with the arrow buttons, then adjust the options." : tool.settings.length ? "Adjust the options, or keep the defaults." : "There are no options to set. The defaults give the best result.",
    tool.mode === "combine" ? `Press ${tool.title} and download the result.` : "Press Convert and download each result, or all of them as a ZIP.",
  ];
}

function faq(tool: Tool) {
  const list = [
    { q: `Is ${tool.title} free?`, a: "Yes. There's no account, watermark or daily limit for tools that run in your browser." },
    { q: "Are my files uploaded?", a: `No. ${tool.title} runs entirely in your browser, so your files stay on your device.` },
    { q: "What is the size limit?", a: `Up to ${tool.maxSizeMB} MB per file. Larger files may work on computers with more memory, but phones can run out of memory sooner.` },
  ];
  if (tool.slug.endsWith("-to-jpg") && tool.category === "image") list.push({ q: "What happens to transparent areas?", a: "JPG can't store transparency, so transparent pixels are filled with a background colour. White is the default; you can change it in the options." });
  if (tool.engine === "audio") list.push({ q: "Why WAV?", a: "WAV is uncompressed, so it keeps all the quality of the decoded audio and opens in every editor. MP3 output is coming soon." });
  return list;
}

export default async function ToolPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool || tool.status !== "available") notFound();
  const category = CATEGORIES.find((c) => c.id === tool.category)!;
  const related = AVAILABLE_TOOLS.filter((t) => t.slug !== tool.slug && (t.category === tool.category || t.inputs.some((f) => tool.inputs.includes(f)))).slice(0, 8);
  const formats = [...new Set([...tool.inputs, tool.output])].filter((f) => FORMATS[f] && f !== "any" && f !== "same");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `Convero ${tool.title}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: tool.description,
  };

  return (
    <>
      <Hero
        eyebrow={
          <nav aria-label="Breadcrumb">
            <Eyebrow>
              <Link href="/tools" className="hover:underline">
                Tools
              </Link>
              <span aria-hidden="true">/</span>
              <Link href={`/tools/${category.id}`} className="hover:underline">
                {category.label}
              </Link>
            </Eyebrow>
          </nav>
        }
        title={tool.title}
        subtitle={tool.description}
      >
        <Workspace tool={tool} />
      </Hero>
      <main id="main" className="mx-auto w-full max-w-[1200px] space-y-16 px-4 pb-20 pt-6 md:px-8">
        <div className="grid gap-4 lg:grid-cols-3">
          <section aria-labelledby="howto" className="rounded-panel border border-line bg-surface p-6 shadow-card lg:col-span-2">
            <h2 id="howto" className="text-[22px] font-medium leading-[1.3] tracking-[-0.01em]">
              How to use {tool.title}
            </h2>
            <ol className="mt-5 space-y-4">
              {steps(tool).map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="tabular grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-[14px] font-medium">{i + 1}</span>
                  <p className="pt-1 text-[15px] leading-6 text-fg-2">{s}</p>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="formats" className="rounded-panel border border-line bg-surface p-6 shadow-card">
            <h2 id="formats" className="text-[22px] font-medium leading-[1.3] tracking-[-0.01em]">
              Formats
            </h2>
            <dl className="mt-5 space-y-3">
              {formats.slice(0, 6).map((f) => (
                <div key={f} className="flex items-baseline gap-3">
                  <dt className="w-14 shrink-0 text-[14px] font-semibold">{FORMATS[f].label}</dt>
                  <dd className="text-[14px] text-fg-2">{FORMATS[f].name}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related">
            <h2 id="related" className="mb-5 text-[22px] font-medium leading-[1.3] tracking-[-0.01em]">
              Related tools
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((t) => (
                <li key={t.slug}>
                  <Link href={`/${t.slug}`} className="group flex h-full items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-card transition-colors hover:border-line-strong">
                    <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-sunken">
                      <CategoryIcon category={t.category} />
                    </span>
                    <span className="flex-1 text-[15px] font-medium">{t.title}</span>
                    <ArrowRight size={16} className="text-fg-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Faq items={faq(tool)} title={`${tool.title} questions`} />
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
