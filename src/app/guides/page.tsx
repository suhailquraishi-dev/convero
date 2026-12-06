import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, PageShell } from "@/components/Hero";
import { SectionHeading } from "@/components/Sections";
import { JsonLd } from "@/components/JsonLd";
import { GUIDES } from "@/lib/guides";
import { breadcrumbLd } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Guides and research",
  description: "Short, practical guides to image, PDF and file formats, and reproducible measurements of file size and quality, from Convero.",
  alternates: { canonical: "/guides" },
};

export default function GuidesIndex() {
  const groups = [
    { id: "research", title: "Research", items: GUIDES.filter((g) => g.kind === "research") },
    { id: "guides", title: "Guides", items: GUIDES.filter((g) => g.kind === "guide") },
  ];
  return (
    <PageShell>
      <PageIntro title="Guides and research" description="Practical answers about file formats, with measurements you can reproduce." />
      <div className="container-page space-y-12 pb-20">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`g-${g.id}`}>
            <SectionHeading id={`g-${g.id}`} title={g.title} />
            <ul className="divide-y divide-line border-y border-line">
              {g.items.map((it) => (
                <li key={it.slug} className="py-4">
                  <Link href={`/guides/${it.slug}`} className="text-body font-semibold text-fg hover:underline">
                    {it.title}
                  </Link>
                  <p className="mt-1 max-w-[72ch] text-sm text-fg-2">{it.description}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <JsonLd data={breadcrumbLd([{ name: "Guides", path: "/guides" }])} />
    </PageShell>
  );
}
