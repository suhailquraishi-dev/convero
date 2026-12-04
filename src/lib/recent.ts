const KEY = "convero:recent-tools";

export function getRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function pushRecent(slug: string) {
  try {
    const next = [slug, ...getRecent().filter((s) => s !== slug)].slice(0, 6);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("convero:recent"));
  } catch {
    // Storage can be unavailable in private modes; recent tools are optional.
  }
}
