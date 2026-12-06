import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro, PageShell } from "@/components/Hero";
import { Roadmap, ToolDirectory } from "@/components/ToolDirectory";
import { JsonLd } from "@/components/JsonLd";
import { LIVE_CATEGORIES, toolsForCategory } from "@/lib/registry";
import { breadcrumbLd } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams() {
  // Only categories with working tools get a page: no thin pages for planned ones.
  return LIVE_CATEGORIES.map((c) => ({ category: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[category]">): Promise<Metadata> {
  const { category } = await params;
  const c = LIVE_CATEGORIES.find((x) => x.id === category);
  if (!c) return {};
  return { title: `${c.label} tools`, description: c.blurb, alternates: { canonical: `/tools/${c.id}` } };
}

export default async function CategoryPage({ params }: PageProps<"/tools/[category]">) {
  const { category } = await params;
  const c = LIVE_CATEGORIES.find((x) => x.id === category);
  if (!c) notFound();
  const ready = toolsForCategory(c.id).filter((t) => t.status === "available").length;
  return (
    <PageShell>
      <PageIntro
        crumbs={[{ href: "/tools", label: "All tools" }]}
        title={`${c.label} tools`}
        description={`${c.blurb} ${ready} ${ready === 1 ? "tool" : "tools"}, all running in your browser.`}
      />
      <div className="container-page pb-20">
        <ToolDirectory only={c.id} headingLevel={2} />
        <Roadmap only={c.id} />
      </div>
      <JsonLd data={breadcrumbLd([{ name: "All tools", path: "/tools" }, { name: `${c.label} tools`, path: `/tools/${c.id}` }])} />
    </PageShell>
  );
}
