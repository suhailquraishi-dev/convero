import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro, PageShell } from "@/components/Hero";
import { FileIcon } from "@/components/FileIcon";
import { GuideText } from "@/components/GuideText";
import { JsonLd } from "@/components/JsonLd";
import { getGuide, GUIDES } from "@/lib/guides";
import { getPreset } from "@/lib/landing";
import { getTool, toolIconFormat } from "@/lib/registry";
import { breadcrumbLd, ORG_ID } from "@/lib/schema";
import { OG_IMAGE, SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { title: `${g.title} | Convero`, description: g.description, url: `/guides/${g.slug}`, type: "article", publishedTime: g.published, modifiedTime: g.updated, images: [OG_IMAGE] },
  };
}

const date = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const path = `/guides/${g.slug}`;
  const tools = g.tools.map((s) => {
    const t = getTool(s);
    if (t) return { slug: s, title: t.title, icon: toolIconFormat(t) };
    const p = getPreset(s)!;
    return { slug: s, title: p.title, icon: toolIconFormat(getTool(p.base)!) };
  });
  return (
    <PageShell>
      <PageIntro crumbs={[{ href: "/guides", label: "Guides" }]} title={g.title} description={g.description} />
      <div className="container-page pb-20">
        <article className="max-w-[72ch] border-t border-line pt-6 [&_a]:font-semibold [&_a]:text-fg [&_a]:underline [&_h2]:mt-10 [&_h2]:text-h2-sm [&_h2]:text-fg [&_li]:mt-2 [&_p]:mt-3 [&_p]:text-body [&_p]:text-fg-2 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-fg-2">
          <p className="text-meta text-fg-3">
            By Convero · Published <time dateTime={g.published}>{date(g.published)}</time>
            {g.updated !== g.published && (
              <>
                {" "}
                · Updated <time dateTime={g.updated}>{date(g.updated)}</time>
              </>
            )}
          </p>
          <p className="!text-lead-sm !text-fg">{g.answer}</p>
          {g.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.body?.map((b, i) => (
                <p key={i}>
                  <GuideText text={b} />
                </p>
              ))}
              {s.list && (
                <ul>
                  {s.list.map((l, i) => (
                    <li key={i}>
                      <GuideText text={l} />
                    </li>
                  ))}
                </ul>
              )}
              {s.table && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[480px] border-y border-line text-left text-sm">
                    <caption className="pb-2 text-left text-meta text-fg-3">{s.table.caption}</caption>
                    <thead>
                      <tr className="border-b border-line">
                        {s.table.head.map((h, i) => (
                          <th key={i} scope="col" className="py-2 pr-4 font-semibold">
                            {h || <span className="sr-only">Item</span>}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {s.table.rows.map((r, i) => (
                        <tr key={i}>
                          {r.map((c, j) =>
                            j === 0 ? (
                              <th key={j} scope="row" className="py-2 pr-4 align-top font-semibold">
                                {c}
                              </th>
                            ) : (
                              <td key={j} className="tabular py-2 pr-4 align-top text-fg-2">
                                {c}
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
          <section>
            <h2>Tools for this</h2>
            <ul className="!list-none !pl-0">
              {tools.map((t) => (
                <li key={t.slug}>
                  <Link href={`/${t.slug}`} className="inline-flex items-center gap-2 !no-underline hover:!underline">
                    <FileIcon format={t.icon} size={20} /> {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: g.title,
          description: g.description,
          datePublished: `${g.published}T00:00:00+00:00`,
          dateModified: `${g.updated}T00:00:00+00:00`,
          image: `${SITE_URL}${OG_IMAGE.url}`,
          url: `${SITE_URL}${path}`,
          mainEntityOfPage: `${SITE_URL}${path}`,
          inLanguage: "en",
          author: { "@type": "Organization", "@id": ORG_ID, name: "Convero", url: `${SITE_URL}/` },
          publisher: { "@type": "Organization", "@id": ORG_ID, name: "Convero", url: `${SITE_URL}/`, logo: { "@type": "ImageObject", url: `${SITE_URL}/apple-icon.png` } },
        }}
      />
      <JsonLd data={breadcrumbLd([{ name: "Guides", path: "/guides" }, { name: g.title, path }])} />
    </PageShell>
  );
}
