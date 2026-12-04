import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eyebrow, Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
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
  const tools = toolsForCategory(c.id);
  const ready = tools.filter((t) => t.status === "available").length;
  return (
    <>
      <Hero
        eyebrow={
          <nav aria-label="Breadcrumb">
            <Eyebrow>
              <Link href="/tools" className="hover:underline">
                All tools
              </Link>
            </Eyebrow>
          </nav>
        }
        title={`${c.label} tools`}
        subtitle={ready ? `${c.blurb} ${ready} ready now.` : `${c.blurb} These tools are in development and will appear here once they pass testing.`}
      />
      <main id="main" className="mx-auto w-full max-w-[1200px] px-4 pb-20 md:px-8">
        <ToolDirectory only={c.id} headingLevel={2} />
      </main>
      <Footer />
    </>
  );
}
