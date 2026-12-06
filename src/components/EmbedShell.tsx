"use client";

import { useEffect } from "react";
import { connectToParent, onParentMessage, SITE_ORIGIN, toParent } from "@/lib/embed";

/**
 * Runs inside the converter iframe: reports its height to the page, receives the visible part of
 * the window (so dialogs and notices appear where the visitor is looking), and hands link clicks
 * to the page so the site, not the iframe, navigates. Renders nothing.
 */
export function EmbedShell() {
  useEffect(() => {
    const disconnect = connectToParent();
    const root = document.getElementById("embed-root")!;

    // Height, including popovers that reach below the converter.
    let last = 0;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const h = Math.ceil(Math.max(root.scrollHeight, root.getBoundingClientRect().height));
        if (h !== last) {
          last = h;
          toParent({ t: "height", h });
        }
      });
    };
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    const mutate = new MutationObserver(measure);
    mutate.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "open", "hidden"] });
    measure();

    const html = document.documentElement;
    const off = onParentMessage((m) => {
      if (m.t === "ping") toParent({ t: "pong" });
      if (m.t === "init") {
        last = 0;
        measure();
      }
      if (m.t !== "viewport") return;
      const px = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? `${Math.max(0, Math.round(v))}px` : "0px");
      html.style.setProperty("--vv-top", px(m.top));
      html.style.setProperty("--vv-height", px(m.height));
      html.style.setProperty("--vv-bottom", px(m.bottom));
    });

    // Links open on the page around the converter, never inside the iframe.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.hasAttribute("download") || a.href.startsWith("blob:")) return;
      const url = new URL(a.href, location.href);
      if (a.target === "_blank") return;
      e.preventDefault();
      if (url.origin === location.origin || url.origin === SITE_ORIGIN) toParent({ t: "navigate", href: url.pathname + url.search, guard: true });
      else window.open(url.href, "_blank", "noopener,noreferrer");
    };
    // Capture phase, before next/link: it skips clicks that are already handled.
    window.addEventListener("click", onClick, true);

    return () => {
      disconnect();
      off();
      resize.disconnect();
      mutate.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("click", onClick, true);
    };
  }, []);
  return null;
}
