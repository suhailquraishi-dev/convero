import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro, PageShell } from "@/components/Hero";
import { ToolDirectory } from "@/components/ToolDirectory";
import { CATEGORIES } from "@/lib/formats";
import { toolsForCategory } from "@/lib/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[category]">): Promise<Metadata> {
  const { category } = await params;
  const c = CATEGORIES.find((x) => x.id === category);
  if (!c) return {};
  return { title: `${c.label} tools`, description: c.blurb, alternates: { canonical: `/tools/${c.id}` } };
}

export default async function CategoryPage({ params }: PageProps<"/tools/[category]">) {
  const { category } = await params;
  const c = CATEGORIES.find((x) => x.id === category);
  if (!c) notFound();
  const ready = toolsForCategory(c.id).filter((t) => t.status === "available").length;
  return (
    <PageShell>
      <PageIntro
        crumbs={[{ href: "/tools", label: "All tools" }]}
        title={`${c.label} tools`}
        description={ready ? `${c.blurb} ${ready} ${ready === 1 ? "tool" : "tools"} available.` : `${c.blurb} These tools are not available yet.`}
      />
      <div className="container-page pb-20">
        <ToolDirectory only={c.id} headingLevel={2} />
      </div>
    </PageShell>
  );
}
