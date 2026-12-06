import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { PageIntro, PageShell } from "@/components/Hero";
import { Faq, SectionHeading } from "@/components/Sections";
import { FileIcon } from "@/components/FileIcon";
import { FavouriteButton } from "@/components/FavouriteButton";
import { AdSlot } from "@/components/AdSlot";
import { PairSwitcher } from "@/components/PairSwitcher";
import { EmbeddedWorkspace } from "@/components/EmbeddedWorkspace";
import { ShareButton } from "@/components/ShareButton";
import { CATEGORIES, FORMATS } from "@/lib/formats";
import { getTool, pairTools, Tool, toolHeading, toolIconFormat } from "@/lib/registry";
import { FORMAT_FACTS, toolLimitations, toolUseCases } from "@/lib/format-facts";
import { getHub, getPreset, HUBS, presetTool, PRESETS, type Hub, type Preset } from "@/lib/landing";
import { relatedGroups } from "@/lib/related";
import { SLUG_PAGES } from "@/lib/routes";
import { OG_IMAGE, SITE_URL } from "@/lib/site";
import { breadcrumbLd, ORG_ID } from "@/lib/schema";
import { guidesForTool } from "@/lib/guides";
import { JsonLd as Ld } from "@/components/JsonLd";

export const dynamicParams = false;

export function generateStaticParams() {
  return SLUG_PAGES.map((slug) => ({ slug }));
}

const label = (f: string) => FORMATS[f]?.label ?? f.toUpperCase();

/**
 * Search snippet: names JPEG alongside JPG, and states only what is true of every tool here.
 * Whole sentences are kept while the snippet stays within about 160 characters, so it is not cut off.
 */
function metaDescription(text: string) {
  const suffix = " No uploads or sign-up.";
  const sentences = text.replace(/\bJPG\b/, "JPG (JPEG)").match(/[^.]+\.(\s|$)/g) ?? [text];
  let out = sentences[0].trim();
  for (const s of sentences.slice(1)) if ((out + " " + s.trim() + suffix).length <= 160) out += " " + s.trim();
  return out + suffix;
}

/**
 * Search titles that use the words people search for when the tool's own name differs.
 * Evidence: Bing Keyword Research, docs/growth/research/bing-keyword-impressions-2026-12-06.tsv
 * ("jpg to pdf" about 1.97 million Bing impressions in 3 months, "images to pdf" about 26,000).
 */
const SEO_TITLES: Record<string, string> = {
  "images-to-pdf": "JPG to PDF: combine images into one PDF, free",
};

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  const preset = getPreset(slug);
  const hub = getHub(slug);
  let title: string;
  let description: string;
  if (tool && tool.status === "available") {
    title = SEO_TITLES[tool.slug] ?? `${toolHeading(tool)}: free and private`;
    description = metaDescription(tool.description);
  } else if (preset) {
    title = `${preset.title}: free and private`;
    description = metaDescription(preset.description);
  } else if (hub) {
    title = `${label(hub.format)} converter: convert and edit ${label(hub.format)} files`;
    description = hubDescription(hub);
  } else return {};
  return {
    title,
    description,
    alternates: { canonical: `/${slug}` },
    openGraph: { title: `${title} | Convero`, description, url: `/${slug}`, type: "website", images: [OG_IMAGE] },
  };
}

function hubDescription(hub: Hub) {
  const f = label(hub.format);
  const parts = [hub.from.length && `convert ${f} to other formats`, hub.to.length && `make ${f} files from others`, hub.edit.length && `edit ${f} files`].filter(Boolean);
  return `Every Convero tool for ${f} in one place: ${parts.join(", ")}. All in your browser, with no uploads or sign-up.`;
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
    { q: "Are my files uploaded?", a: `No. ${tool.title} runs in your browser, so your files stay on your device. Convero has no server that receives them.` },
    { q: "What is the size limit?", a: `Up to ${tool.maxSizeMB} MB per file. Larger files may work on computers with more memory, but phones can run out of memory sooner.` },
  ];
  if (tool.output === "jpg" && tool.category === "image") list.push({ q: "What happens to transparent areas?", a: "JPG can't store transparency, so transparent pixels are filled with a background colour. White is the default; you can change it in the options." });
  if (tool.output === "png" && tool.inputs.includes("jpg")) list.push({ q: "Does converting JPG to PNG improve quality?", a: "No. PNG saves every pixel without further loss, but it cannot bring back detail that JPG compression already removed, and it does not add transparency. The PNG is usually larger." });
  if (tool.engine === "audio") list.push({ q: "Why WAV?", a: "WAV is uncompressed, so it keeps everything the browser decoded and opens in almost every editor. It cannot add quality the original did not have, and files are much larger than MP3 or AAC." });
  if (tool.destination) list.push({ q: "Can I mix formats in one go?", a: `Yes. Each file is detected on its own and converted to ${label(tool.output)}. Files that cannot be read are marked and do not stop the others.` });
  return list;
}


/** Compact, crawlable links to other tools. */
function LinkList({ tools }: { tools: Tool[] }) {
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => (
        <li key={t.slug} className="min-w-0 border-b border-line">
          <Link href={`/${t.slug}`} className="flex items-center gap-3 rounded-sm py-3 text-body font-semibold text-fg hover:underline">
            <FileIcon format={toolIconFormat(t)} size={24} />
            <span className="truncate">{t.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PrivacyLine({ tool }: { tool: Tool }) {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-fg-2">
      <Lock size={14} aria-hidden="true" className="text-fg-3" />
      <span>Up to {tool.maxSizeMB} MB per file</span>
      <span aria-hidden="true" className="text-fg-3">·</span>
      <span>No sign-up</span>
    </p>
  );
}

export default async function SlugPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (tool && tool.status === "available") return <ToolPage tool={tool} />;
  const preset = getPreset(slug);
  if (preset) return <ToolPage tool={presetTool(preset)} preset={preset} />;
  const hub = getHub(slug);
  if (hub) return <HubPage hub={hub} />;
  notFound();
}

function ToolPage({ tool, preset }: { tool: Tool; preset?: Preset }) {
  const category = CATEGORIES.find((c) => c.id === tool.category)!;
  const path = `/${preset?.slug ?? tool.slug}`;
  const heading = preset?.title ?? toolHeading(tool);
  const groups = relatedGroups(tool);
  const formats = [...new Set([...tool.inputs, tool.output])].filter((f) => FORMATS[f] && f !== "any" && f !== "same");
  const pairs = pairTools().map((t) => ({ slug: t.slug, from: t.inputs[0], to: t.output }));
  const current = !preset ? pairs.find((p) => p.slug === tool.slug) : undefined;
  const labels = Object.fromEntries(pairs.flatMap((p) => [p.from, p.to]).map((f) => [f, label(f)]));
  const hubLinks = HUBS.filter((h) => formats.includes(h.format));
  // Presets of this tool: the others on a preset page, all of them on the base tool's own page.
  const guides = guidesForTool(preset?.slug ?? tool.slug).concat(preset ? guidesForTool(tool.slug) : []).filter((g, i, a) => a.indexOf(g) === i);
  const siblings = PRESETS.filter((p) => p.base === (preset?.base ?? tool.slug) && p.slug !== preset?.slug);

  const crumbs = [
    { href: "/tools", label: "Tools" },
    { href: `/tools/${category.id}`, label: category.label },
    ...(preset ? [{ href: `/${tool.slug}`, label: tool.title }] : []),
  ];

  return (
    <PageShell>
      <PageIntro
        crumbs={crumbs}
        title={heading}
        description={preset?.description ?? tool.description}
        aside={
          <div className="flex items-center gap-1">
            <ShareButton path={path} title={heading} tool={tool.slug} />
            <FavouriteButton slug={tool.slug} title={tool.title} variant="button" />
          </div>
        }
      >
        {current && <PairSwitcher pairs={pairs} current={current} labels={labels} />}
      </PageIntro>
      <div className="container-page">
        <EmbeddedWorkspace slug={preset?.slug ?? tool.slug} title={`${tool.title} converter`} kind={tool.category === "developer" ? "editor" : "tool"} />
        <PrivacyLine tool={tool} />
        {preset && <p className="mt-4 max-w-[72ch] text-body text-fg-2">{preset.note}</p>}
      </div>
      <div className="container-page space-y-12 py-12 md:space-y-16 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-12">
          <section aria-labelledby="howto">
            <SectionHeading id="howto" title={`How to ${preset ? preset.title.charAt(0).toLowerCase() + preset.title.slice(1) : `use ${tool.title}`}`} />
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
            {hubLinks.length > 0 && (
              <p className="mt-3 text-sm text-fg-2">
                All tools for{" "}
                {hubLinks.map((h, i) => (
                  <span key={h.slug}>
                    {i > 0 && ", "}
                    <Link href={`/${h.slug}`} className="font-semibold text-fg hover:underline">
                      {label(h.format)}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </section>
        </div>

        <ToolDetails tool={tool} />

        {siblings.length > 0 && (
          <section aria-labelledby="other-presets">
            <SectionHeading id="other-presets" title={preset ? "Other sizes" : "Common sizes"} />
            <ul className="flex flex-wrap gap-2">
              {siblings.map((p) => (
                <li key={p.slug}>
                  <Link href={`/${p.slug}`} className="inline-flex h-9 items-center rounded-full border border-line px-4 text-sm font-semibold text-fg hover:border-line-strong hover:bg-sunken">
                    {p.title.replace(/^(Compress|Resize) image to /, "")}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`rel-${g.id}`}>
            <SectionHeading id={`rel-${g.id}`} title={g.title} />
            <LinkList tools={g.tools} />
          </section>
        ))}

        {guides.length > 0 && (
          <section aria-labelledby="guides">
            <SectionHeading id="guides" title="Guides" />
            <ul className="space-y-2">
              {guides.map((g) => (
                <li key={g.slug}>
                  <Link href={`/guides/${g.slug}`} className="text-body font-semibold text-fg hover:underline">
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <AdSlot id="tool-content" />

        <Faq items={faq(tool)} title={`${preset ? preset.title : tool.title} questions`} />
      </div>
      <Ld
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: `Convero ${heading}`,
          url: `${SITE_URL}${path}`,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          browserRequirements: "Requires JavaScript",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          isAccessibleForFree: true,
          publisher: { "@type": "Organization", "@id": ORG_ID, name: "Convero", url: `${SITE_URL}/` },
          description: preset?.description ?? tool.description,
        }}
      />
      <Ld data={breadcrumbLd([...crumbs.map((c) => ({ name: c.label, path: c.href })), { name: heading, path }])} />
    </PageShell>
  );
}

function HubPage({ hub }: { hub: Hub }) {
  const f = label(hub.format);
  const facts = FORMAT_FACTS[hub.format];
  const crumbs = [{ href: "/tools", label: "Tools" }];
  const sections = [
    { id: "from", title: `Convert ${f} to another format`, tools: hub.from },
    { id: "to", title: `Convert to ${f}`, tools: hub.to },
    { id: "edit", title: `Edit ${f} files`, tools: hub.edit },
  ].filter((s) => s.tools.length);
  return (
    <PageShell>
      <PageIntro crumbs={crumbs} title={`${f} converter`} description={`Add a ${f} file to see what you can do with it, or pick a tool below. Everything runs in your browser.`} />
      <div className="container-page">
        <EmbeddedWorkspace title={`${f} converter`} />
      </div>
      <div className="container-page space-y-12 py-12 md:space-y-16 md:py-16">
        {sections.map((s) => (
          <section key={s.id} aria-labelledby={`hub-${s.id}`}>
            <SectionHeading id={`hub-${s.id}`} title={s.title} />
            <LinkList tools={s.tools} />
          </section>
        ))}
        {facts && (
          <section aria-labelledby="about-format">
            <SectionHeading id="about-format" title={`About ${f}`} />
            <p className="max-w-[72ch] text-body text-fg-2">
              {FORMATS[hub.format].name}. {facts.typicalUse}. {facts.chooseWhen}
            </p>
            <dl className="mt-4 max-w-[72ch] divide-y divide-line border-y border-line text-sm">
              {(["compression", "transparency", "animation"] as const)
                .filter((k) => facts[k] !== "Not applicable")
                .map((k) => (
                  <div key={k} className="flex gap-4 py-3">
                    <dt className="w-32 shrink-0 font-semibold capitalize">{k}</dt>
                    <dd className="text-fg-2">{facts[k]}</dd>
                  </div>
                ))}
            </dl>
          </section>
        )}
      </div>
      <Ld data={breadcrumbLd([{ name: "Tools", path: "/tools" }, { name: `${f} converter`, path: `/${hub.slug}` }])} />
    </PageShell>
  );
}

const FACT_ROWS = [
  { key: "compression", label: "Compression" },
  { key: "transparency", label: "Transparency" },
  { key: "animation", label: "Animation" },
  { key: "typicalUse", label: "Typical use" },
] as const;

/** Format comparison, limitations and use cases, all generated from src/lib/format-facts.ts. */
function ToolDetails({ tool }: { tool: Tool }) {
  const input = tool.inputs.length === 1 ? tool.inputs[0] : null;
  const output = tool.output === "same" ? null : tool.output;
  const inFacts = input ? FORMAT_FACTS[input] : undefined;
  const outFacts = output ? FORMAT_FACTS[output] : undefined;
  const compare = input && output && input !== output && inFacts && outFacts;
  // Image facts like transparency mean nothing for audio, data or archives.
  const rows = FACT_ROWS.filter((r) => !compare || inFacts[r.key] !== "Not applicable" || outFacts[r.key] !== "Not applicable");
  const limits = toolLimitations(tool);
  const uses = toolUseCases(tool);

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12">
      {compare && (
        <section aria-labelledby="compare" className="lg:col-span-2">
          <SectionHeading id="compare" title={`${FORMATS[input].label} and ${FORMATS[output].label} compared`} />
          <p className="mb-4 max-w-[72ch] text-body text-fg-2">{outFacts.chooseWhen}</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-y border-line text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-3 pr-4 font-semibold text-fg-3">
                    <span className="sr-only">Property</span>
                  </th>
                  <th scope="col" className="py-3 pr-4 font-semibold">{FORMATS[input].label}</th>
                  <th scope="col" className="py-3 font-semibold">{FORMATS[output].label}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.key}>
                    <th scope="row" className="py-3 pr-4 align-top font-semibold">{r.label}</th>
                    <td className="py-3 pr-4 align-top text-fg-2">{inFacts[r.key]}</td>
                    <td className="py-3 align-top text-fg-2">{outFacts[r.key]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {!compare && outFacts && input !== output && (
        <section aria-labelledby="when" className="lg:col-span-2">
          <SectionHeading id="when" title={`When to use ${FORMATS[output!].label}`} />
          <p className="max-w-[72ch] text-body text-fg-2">
            {outFacts.chooseWhen} {FORMATS[output!].label} is typically used for: {outFacts.typicalUse.charAt(0).toLowerCase() + outFacts.typicalUse.slice(1)}.
          </p>
        </section>
      )}
      {uses.length > 0 && (
        <section aria-labelledby="uses">
          <SectionHeading id="uses" title="Good for" />
          <ul className="list-disc space-y-2 pl-5 text-body text-fg-2">
            {uses.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="limits">
        <SectionHeading id="limits" title="Limitations" />
        <ul className="list-disc space-y-2 pl-5 text-body text-fg-2">
          {limits.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
