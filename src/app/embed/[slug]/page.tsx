import { notFound } from "next/navigation";
import { Workspace } from "@/components/workspace/Workspace";
import { getPreset, presetTool, PRESETS } from "@/lib/landing";
import { AVAILABLE_TOOLS, getTool } from "@/lib/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return [...AVAILABLE_TOOLS.map((t) => ({ slug: t.slug })), ...PRESETS.map((p) => ({ slug: p.slug }))];
}

/** One tool's converter, for its page and its preset pages. */
export default async function EmbedTool({ params }: PageProps<"/embed/[slug]">) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (tool && tool.status === "available") return <Workspace tool={tool} />;
  const preset = getPreset(slug);
  if (preset) return <Workspace tool={presetTool(preset)} />;
  notFound();
}
