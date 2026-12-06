"use client";

import { useSyncExternalStore } from "react";
import { countingAllowed, INTERNAL_KEY, isInternal } from "@/lib/attribution";
import { RELEASE } from "@/lib/build";
import { SITE_URL } from "@/lib/site";
import { Button } from "./ui/button";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Marks or unmarks this browser as internal, and shows whether it would be counted. */
export function InternalToggle() {
  const internal = useSyncExternalStore(subscribe, isInternal, () => false);
  const status = useSyncExternalStore(
    subscribe,
    () => {
      const siteHost = new URL(SITE_URL).hostname;
      if (internal) return "Not counted: this browser is marked internal.";
      if (RELEASE.environment !== "production") return `Not counted: this is a ${RELEASE.environment} build.`;
      if (location.hostname !== siteHost) return `Not counted: only ${siteHost} is counted.`;
      return countingAllowed({ environment: RELEASE.environment, host: location.hostname, siteHost, internal, webdriver: !!navigator.webdriver })
        ? "Counted."
        : "Not counted: automated browser.";
    },
    () => "",
  );
  const set = (on: boolean) => {
    try {
      if (on) localStorage.setItem(INTERNAL_KEY, "1");
      else localStorage.removeItem(INTERNAL_KEY);
    } catch {
      // Storage blocked: nothing to change.
    }
    listeners.forEach((l) => l());
  };
  return (
    <>
      <p>
        <strong>This browser:</strong> <span data-testid="internal-status">{status}</span>
      </p>
      <p>
        Build {RELEASE.version}+{RELEASE.commit}, {RELEASE.environment}.
      </p>
      <Button variant={internal ? "secondary" : "primary"} onClick={() => set(!internal)}>
        {internal ? "Count this browser again" : "Exclude this browser"}
      </Button>
    </>
  );
}
