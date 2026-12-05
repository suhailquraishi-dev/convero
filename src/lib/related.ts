/**
 * Related tools for a tool page, grouped by what the visitor is likely to do next.
 * Each group links to real, working tools only, and a tool appears in one group at most.
 */
import { FORMATS } from "./formats";
import { AVAILABLE_TOOLS, getTool, reverseTool, type Tool } from "./registry";

export interface RelatedGroup {
  id: string;
  title: string;
  tools: Tool[];
}

const label = (f: string) => FORMATS[f]?.label ?? f.toUpperCase();

export function relatedGroups(tool: Tool, limit = 6): RelatedGroup[] {
  const used = new Set<string>([tool.slug]);
  const take = (list: Tool[]) => {
    const out = list.filter((t) => !used.has(t.slug)).slice(0, limit);
    out.forEach((t) => used.add(t.slug));
    return out;
  };
  const groups: RelatedGroup[] = [];
  const push = (id: string, title: string, list: Tool[]) => {
    const tools = take(list);
    if (tools.length) groups.push({ id, title, tools });
  };

  const single = tool.inputs.length === 1 ? tool.inputs[0] : null;
  const out = FORMATS[tool.output] ? tool.output : null;

  const rev = reverseTool(tool);
  if (rev) push("reverse", "Reverse conversion", [rev]);

  // What comes next for the result: edit or convert it further.
  const result = out ?? (tool.output === "same" && single ? single : null);
  if (result) {
    const next = AVAILABLE_TOOLS.filter((t) => t.inputs.includes(result) && !t.destination && (t.kind === "edit" || t.mode === "combine"));
    push("next", `Next steps for your ${label(result)}`, next);
  }
  if (single && out) {
    push("from", `Convert ${label(single)} to other formats`, AVAILABLE_TOOLS.filter((t) => t.inputs.length === 1 && t.inputs[0] === single && t.output !== out && !t.destination && t.kind === "convert"));
    push("to", `Convert other formats to ${label(out)}`, AVAILABLE_TOOLS.filter((t) => t.output === out && t.kind === "convert" && !(t.inputs.length === 1 && t.inputs[0] === single)));
  } else if (tool.destination && out) {
    push("to", `Convert to ${label(out)} from one format`, AVAILABLE_TOOLS.filter((t) => t.output === out && t.inputs.length === 1 && !t.destination));
  } else {
    // Edit tools and multi-format tools: others in the same category, then format hubs are linked from the page.
    push("same", `More ${tool.category === "pdf" ? "PDF" : tool.category} tools`, AVAILABLE_TOOLS.filter((t) => t.category === tool.category && t.kind === tool.kind && !t.destination));
  }
  if (!groups.length) push("same", "Related tools", AVAILABLE_TOOLS.filter((t) => t.category === tool.category));
  return groups;
}

/** Popular follow-ups shown on preset pages, kept short. */
export function presetRelated(base: string) {
  return [getTool(base)!, ...AVAILABLE_TOOLS.filter((t) => t.category === "image" && t.kind === "edit" && t.slug !== base)].slice(0, 6);
}
