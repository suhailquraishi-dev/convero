const KEY = "convero:favourite-tools";
const EVENT = "convero:favourites";

/** Tools starred on this device. Stored locally only; nothing is sent anywhere. */
export function getFavourites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 24) : [];
  } catch {
    return [];
  }
}

export function isFavourite(slug: string) {
  return getFavourites().includes(slug);
}

export function toggleFavourite(slug: string): boolean {
  const list = getFavourites();
  const on = !list.includes(slug);
  try {
    localStorage.setItem(KEY, JSON.stringify(on ? [slug, ...list] : list.filter((s) => s !== slug)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Storage can be unavailable in private modes; favourites are optional.
  }
  return on;
}

/** Subscribe to changes from this tab and others. */
export function onFavourites(cb: () => void) {
  const storage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", storage);
  };
}
