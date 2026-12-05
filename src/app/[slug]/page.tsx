import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro, PageShell } from "@/components/Hero";
import { Faq, SectionHeading } from "@/components/Sections";
import { ToolGrid } from "@/components/ToolGrid";
import { FileIcon } from "@/components/FileIcon";
import { FavouriteButton } from "@/components/FavouriteButton";
import { AdSlot } from "@/components/AdSlot";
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
    <PageShell>
      <PageIntro
        crumbs={[
          { href: "/tools", label: "Tools" },
          { href: `/tools/${category.id}`, label: category.label },
        ]}
        title={tool.title}
        description={tool.description}
        aside={<FavouriteButton slug={tool.slug} title={tool.title} variant="button" />}
      />
      <div className="container-page">
        <Workspace tool={tool} />
      </div>
      <div className="container-page space-y-12 py-12 md:space-y-16 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-12">
          <section aria-labelledby="howto">
            <SectionHeading id="howto" title={`How to use ${tool.title}`} />
            <ol className="space-y-4">
              {steps(tool).map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="tabular grid size-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{i + 1}</span>
                  <p className="pt-1 text-body text-fg-2">{s}</p>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="formats">
            <SectionHeading id="formats" title="Formats" />
            <dl className="divide-y divide-line border-y border-line">
              {formats.slice(0, 6).map((f) => (
                <div key={f} className="flex items-center gap-3 py-3">
                  <dt className="flex w-20 shrink-0 items-center gap-2 text-sm font-semibold">
                    <FileIcon format={f} size={24} /> {FORMATS[f].label}
                  </dt>
                  <dd className="text-sm text-fg-2">{FORMATS[f].name}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related">
            <SectionHeading id="related" title="Related tools" />
            <ToolGrid tools={related} />
          </section>
        )}

        <AdSlot id="tool-content" />

        <Faq items={faq(tool)} title={`${tool.title} questions`} />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </PageShell>
  );
}
