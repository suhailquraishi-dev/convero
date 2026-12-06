"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCommandPalette } from "./CommandPalette";
import { track, type EventName, type EventProps } from "@/lib/analytics";
import { APP_ORIGIN, embedSrc, MARK, safePath, type FromEmbed, type ToEmbed } from "@/lib/embed";
import { report, reportFromEmbed } from "@/lib/monitoring";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

/**
 * The converter, loaded from its own origin in an iframe (see lib/embed.ts). This page never
 * receives files, file names or results: only the converter's height, whether it is busy, and the
 * same cleaned analytics events the converter would otherwise send itself.
 */
/**
 * Space kept for the converter until it reports its height, so the page does not jump while it
 * loads. Measured from the empty converter at 320 to 1440 px wide (iframe padding included).
 */
/** No first message by then: the converter did not load (offline, blocked, or too little memory). */
const LOAD_TIMEOUT_MS = 15_000;
/** No answer to pings for this long: the converter crashed or is frozen. Long, so heavy work on its main thread is not mistaken for a crash. */
const STUCK_AFTER_MS = 30_000;
const PING_EVERY_MS = 5_000;

const START_HEIGHT = {
  universal: "h-[345px] md:h-[329px] lg:h-[226px]",
  tool: "h-[375px] md:h-[379px] lg:h-[226px]",
  editor: "h-[972px] xl:h-[667px]",
};

export function EmbeddedWorkspace({ slug, title, kind = "universal" }: { slug?: string; title: string; kind?: keyof typeof START_HEIGHT }) {
  const router = useRouter();
  const palette = useCommandPalette();
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [lifted, setLifted] = useState(false);
  const [modal, setModal] = useState<"dialog" | "sheet" | null>(null);
  const work = useRef({ active: false, busy: false, unsaved: false });
  const lastDrag = useRef(0);
  // Recovery: a fresh iframe (new key) when the converter failed to load or stopped answering.
  const [generation, setGeneration] = useState(0);
  const [trouble, setTrouble] = useState<"load" | "stuck" | null>(null);
  const ready = useRef(false);
  const lastSeen = useRef(0);

  const post = useCallback((m: ToEmbed) => {
    frame.current?.contentWindow?.postMessage({ mark: MARK, ...m }, APP_ORIGIN || location.origin);
  }, []);

  // The part of the iframe inside the window, so the converter places dialogs and notices there.
  const sendViewport = useCallback(() => {
    const el = frame.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const top = Math.max(0, -r.top);
    const visibleBottom = Math.max(top, Math.min(r.height, window.innerHeight - r.top));
    post({ t: "viewport", top, height: visibleBottom - top, bottom: Math.max(0, r.height - visibleBottom) });
  }, [post]);

  const confirmLeave = useCallback(() => {
    const { busy, unsaved } = work.current;
    if (!busy && !unsaved) return true;
    return window.confirm(
      busy ? "Files are still being converted. Leave this page and stop them?" : "Some results have not been downloaded. Leave this page and lose them?",
    );
  }, []);

  // Messages from the converter. Anything not from this iframe and its origin is ignored.
  useEffect(() => {
    const appOrigin = APP_ORIGIN || location.origin;
    // Captured once: the "from" handoff is removed from the address bar after the first hello.
    const search = location.search;
    const init = () => {
      post({ t: "init", search });
      sendViewport();
    };
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || e.origin !== appOrigin) return;
      const m = e.data as FromEmbed & { mark?: string };
      if (!m || typeof m !== "object" || m.mark !== MARK) return;
      lastSeen.current = Date.now();
      ready.current = true;
      setTrouble(null);
      switch (m.t) {
        case "ready":
          init();
          break;
        case "pong":
          break;
        case "height":
          if (typeof m.h === "number" && m.h > 0 && m.h < 50_000) setHeight(Math.ceil(m.h));
          break;
        case "state":
          work.current = { active: m.active === true, busy: m.busy === true, unsaved: m.unsaved === true };
          // The hero animation steps aside while the converter is in use.
          window.dispatchEvent(new CustomEvent("convero:workspace", { detail: { active: work.current.active } }));
          break;
        case "navigate": {
          const href = safePath(m.href);
          if (href && (m.guard !== true || confirmLeave())) router.push(href);
          break;
        }
        case "drag":
          lastDrag.current = m.active === true ? Date.now() : 0;
          setLifted(m.active === true);
          break;
        case "modal":
          setModal(m.kind === "dialog" || m.kind === "sheet" ? m.kind : null);
          break;
        case "palette":
          palette.open();
          break;
        case "track":
          track(m.name as EventName, (m.props ?? {}) as EventProps);
          break;
        case "report":
          reportFromEmbed(m);
          break;
      }
    };
    window.addEventListener("message", onMessage);
    if (new URLSearchParams(search).has("from")) window.history.replaceState(null, "", location.pathname);
    // The iframe may have loaded before this page was interactive: say hello from this side too.
    init();
    return () => window.removeEventListener("message", onMessage);
  }, [post, sendViewport, confirmLeave, router, palette]);

  // Load timeout and heartbeat. Hidden tabs throttle timers, so the clock restarts when the tab is shown.
  useEffect(() => {
    ready.current = false;
    lastSeen.current = Date.now();
    const loadTimer = setTimeout(() => {
      if (ready.current) return;
      setTrouble("load");
      report("engine_load_failed", undefined, { tool: "converter-frame" });
    }, LOAD_TIMEOUT_MS);
    const beat = setInterval(() => {
      if (document.hidden || !ready.current) return;
      post({ t: "ping" });
      if (Date.now() - lastSeen.current > STUCK_AFTER_MS) setTrouble("stuck");
    }, PING_EVERY_MS);
    const onVisible = () => {
      if (!document.hidden) lastSeen.current = Date.now();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(loadTimer);
      clearInterval(beat);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [generation, post]);

  const reloadConverter = useCallback(() => {
    work.current = { active: false, busy: false, unsaved: false };
    window.dispatchEvent(new CustomEvent("convero:workspace", { detail: { active: false } }));
    setModal(null);
    setLifted(false);
    setHeight(null);
    setTrouble(null);
    setGeneration((g) => g + 1);
  }, []);

  // Keep the converter told where the window is.
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(sendViewport);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [sendViewport, height, lifted]);

  // Files dragged anywhere on the page: lift the converter over the window so the drop lands in
  // it, not on this page. The converter keeps it lifted while it reports the drag; otherwise it
  // drops back after a moment (a cancelled drag sends no event).
  useEffect(() => {
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes("Files");
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      lastDrag.current = Date.now();
      setLifted(true);
    };
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      // Never let the browser open a dropped file in place of the page.
      e.preventDefault();
      e.dataTransfer!.dropEffect = "none";
      lastDrag.current = Date.now();
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setLifted(false);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, []);
  useEffect(() => {
    if (!lifted) return;
    const id = setInterval(() => {
      if (Date.now() - lastDrag.current > 1200) setLifted(false);
    }, 300);
    return () => clearInterval(id);
  }, [lifted]);

  // Paste: files pasted on the page would pass through it, so instead focus moves into the
  // converter as the shortcut is pressed, and the browser delivers the paste there.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "v" || e.altKey || e.shiftKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      frame.current?.contentWindow?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Format selectors on this page: the converter carries over the files the new tool can take.
  useEffect(() => {
    const onSwitch = (e: Event) => {
      const slug = (e as CustomEvent<{ slug: string }>).detail?.slug;
      if (!work.current.active || typeof slug !== "string") return;
      e.preventDefault();
      post({ t: "switch-tool", slug });
    };
    window.addEventListener("convero:switch-tool", onSwitch);
    return () => window.removeEventListener("convero:switch-tool", onSwitch);
  }, [post]);

  // Warn before leaving unfinished or unsaved work, as the converter did on its own page.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!work.current.busy && !work.current.unsaved) return;
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      if (!confirmLeave()) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [confirmLeave]);

  return (
    <>
      {/* Negative margins match the iframe's inner padding, which keeps shadows and focus rings visible. */}
      <div
        className={cn("relative -mx-3 -mb-6 -mt-1", modal && "z-[46]", !height && START_HEIGHT[kind])}
        style={height ? { height } : undefined}
        data-converter=""
      >
        <iframe
          key={generation}
          ref={frame}
          src={embedSrc(slug)}
          title={title}
          allow="clipboard-write"
          className={cn("block w-full border-0 bg-transparent", lifted ? "fixed inset-0 z-[70] h-full" : "absolute inset-0 h-full")}
        />
        {trouble && (
          <div
            role="alert"
            data-testid="converter-trouble"
            className={cn(
              "absolute inset-x-3 z-10 flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-4 text-meta text-fg shadow-pop sm:flex-row sm:items-center",
              trouble === "load" ? "top-1" : "bottom-6",
            )}
          >
            <p className="flex-1">
              {trouble === "load"
                ? "The converter did not load. Check your connection, then reload it."
                : "The converter is not responding. A very large file may still be working; if it stays stuck, reload it. Files in it will need to be added again."}
            </p>
            <Button variant="primary" size="sm" onClick={reloadConverter}>
              Reload converter
            </Button>
          </div>
        )}
      </div>
      {lifted && <div aria-hidden="true" className="fixed inset-0 z-[69] backdrop-blur-sm" />}
      {modal && (
        <div
          aria-hidden="true"
          className={cn("fixed inset-0 z-[45] animate-fade-in", modal === "dialog" ? "bg-ink/50 backdrop-blur-sm" : "bg-ink/40")}
          onMouseDown={() => post({ t: "dismiss" })}
        />
      )}
    </>
  );
}
