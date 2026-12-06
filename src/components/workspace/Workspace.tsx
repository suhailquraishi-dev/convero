"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Ban,
  CircleAlert,
  CircleCheck,
  Copy,
  Download,
  FileArchive,
  FileText,
  LoaderCircle,
  Lock,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import { detectFile } from "@/lib/detect";
import { CATEGORIES, extensionOf, formatFromExtension, FORMATS, IMAGE_INPUTS } from "@/lib/formats";
import {
  acceptAttribute,
  acceptsFormat,
  settingsFromQuery,
  AVAILABLE_TOOLS,
  defaultSettings,
  getTool,
  Settings,
  sizeProblem,
  Tool,
  TOOLS,
  toolsForInput,
  runLabel,
} from "@/lib/registry";
import { handoff, sweepHandoffs, takeHandoff } from "@/lib/handoff";
import { isEmbedded, onParentMessage, pageSearch, toParent } from "@/lib/embed";
import { loadSamples, samplesFor } from "@/lib/samples";
import { sizeRange, track } from "@/lib/analytics";
import { describeError, issueKind, runTool, warmEngine } from "@/lib/engines";
import { report } from "@/lib/monitoring";
import { pushRecent } from "@/lib/recent";
import { lowMemoryDevice, memoryWarning, previewLimitBytes } from "@/lib/device";
import { cn, downloadBlob, formatBytes } from "@/lib/utils";
import { FileIcon } from "../FileIcon";
import { Button, buttonClass } from "../ui/button";
import { FileName } from "../ui/FileName";
import { useToast } from "../ui/toast";
import { FormatPicker } from "./FormatPicker";
import { SettingsDialog } from "./SettingsDialog";
import { ConfirmDialog } from "./ConfirmDialog";
import { SettingsFields } from "./SettingsFields";
import { ToolAssist } from "./ToolAssist";
import { CompareSlider, TextPreview } from "./Previews";
import { DevEditor } from "./DevEditor";
import type { CombineJob, Item, ResultFile } from "./types";

const MAX_FILES = 100;
/** Total size of files in the workspace at once. Each tool also has its own per-file limit. */
const MAX_TOTAL_BYTES = 2 * 1024 * 1024 * 1024;

/** Two jobs at a time on capable devices, one on low-memory or low-core devices. */
function deviceConcurrency() {
  if (typeof navigator === "undefined") return 1;
  const cores = navigator.hardwareConcurrency || 2;
  return cores <= 4 || lowMemoryDevice() ? 1 : 2;
}

const DEFAULT_TARGET: Record<string, string> = {
  png: "png-to-jpg",
  jpg: "jpg-to-png",
  webp: "webp-to-png",
  svg: "svg-to-png",
  gif: "gif-to-png",
  bmp: "bmp-to-png",
  avif: "avif-to-jpg",
  ico: "ico-to-png",
  pdf: "pdf-to-jpg",
  mp3: "mp3-to-wav",
  ogg: "ogg-to-wav",
  flac: "flac-to-wav",
  m4a: "m4a-to-wav",
  aac: "aac-to-wav",
  wav: "trim-audio",
  mp4: "mp4-to-wav",
  webm: "webm-to-wav",
  mov: "mov-to-wav",
  csv: "csv-to-json",
  json: "json-formatter",
  zip: "extract-zip",
};

let counter = 0;
const uid = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

function initialSettings(tool: Tool | undefined): Settings {
  return tool ? { ...defaultSettings(tool), ...(tool.preset ?? {}) } : {};
}

function makeResults(
  outputs: { blob: Blob; name: string; format: string }[],
): ResultFile[] {
  return outputs.map((o) => ({
    ...o,
    id: uid(),
    url: URL.createObjectURL(o.blob),
    downloaded: false,
  }));
}

function revokeAll(results: ResultFile[]) {
  results.forEach((r) => URL.revokeObjectURL(r.url));
}

function isImage(format: string | null | undefined) {
  return (
    !!format &&
    ["png", "jpg", "webp", "gif", "bmp", "svg", "avif", "ico"].includes(format)
  );
}

/**
 * Whether a drag can be used here, from the MIME types the browser exposes
 * during the drag. Unknown types count as valid: the real check runs on drop.
 * The universal converter takes anything (unsupported files can still be zipped).
 */
function classifyDrag(dt: DataTransfer, tool?: Tool): "valid" | "invalid" {
  if (!tool || tool.inputs.includes("any")) return "valid";
  const types = [...dt.items]
    .filter((i) => i.kind === "file")
    .map((i) => i.type);
  if (!types.length || types.some((t) => !t)) return "valid";
  const ok = new Set(tool.inputs.map((f) => FORMATS[f]?.mime).filter(Boolean));
  if (tool.inputs.some((f) => FORMATS[f]?.category === "audio"))
    types.forEach((t) => t.startsWith("audio/") && ok.add(t));
  return types.some((t) => ok.has(t)) ? "valid" : "invalid";
}

/** Opens a site page: inside the converter iframe the page around it navigates. */
function openPage(router: ReturnType<typeof useRouter>, href: string) {
  if (isEmbedded()) toParent({ t: "navigate", href });
  else router.push(href);
}

export function Workspace({ tool }: { tool?: Tool }) {
  const universal = !tool;
  const [items, setItems] = useState<Item[]>([]);
  const [combine, setCombine] = useState<CombineJob | null>(null);
  const [toolSettings, setToolSettings] = useState<Settings>(() =>
    initialSettings(tool),
  );
  const [dialogFor, setDialogFor] = useState<string | null>(null);
  /** A file drag over the page: "valid", or "invalid" when every dragged type is one this tool cannot take. */
  const [dragging, setDragging] = useState<false | "valid" | "invalid">(false);
  const toast = useToast();
  const hasEditor = tool?.category === "developer";
  const [mode, setMode] = useState<"editor" | "files">(
    hasEditor ? "editor" : "files",
  );
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    if (tool) track("tool_viewed", { tool: tool.slug });
  }, [tool]);
  const [notice, setNotice] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);
  const controllers = useRef(new Map<string, AbortController>());
  const started = useRef(new Set<string>());
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const update = useCallback(
    (id: string, patch: Partial<Item> | ((it: Item) => Partial<Item>)) => {
      setItems((list) =>
        list.map((it) =>
          it.id === id
            ? { ...it, ...(typeof patch === "function" ? patch(it) : patch) }
            : it,
        ),
      );
    },
    [],
  );

  /* ----------------------------- adding files ----------------------------- */

  // Read each PDF's page count and first page, one file at a time.
  const pdfQueue = useRef(Promise.resolve());
  const probePdf = (id: string, file: File) => {
    pdfQueue.current = pdfQueue.current.then(async () => {
      if (!itemsRef.current.some((i) => i.id === id)) return;
      try {
        const { renderThumbnails } = await import("@/lib/engines/pdfjs");
        const ctrl = new AbortController();
        await renderThumbnails(
          file,
          48,
          (n) => update(id, { pages: n }),
          (_, url) => {
            if (itemsRef.current.some((i) => i.id === id))
              update(id, { previewUrl: url });
            else URL.revokeObjectURL(url);
          },
          ctrl.signal,
          1,
        );
      } catch {
        // Unreadable PDFs are reported when they are converted.
      }
    });
  };

  const addFiles = useCallback(
    async (incoming: File[]) => {
      if (!incoming.length) return;
      const room = MAX_FILES - itemsRef.current.length;
      if (room <= 0) {
        setNotice(`You can add up to ${MAX_FILES} files at a time.`);
        return;
      }
      if (incoming.length > room)
        setNotice(
          `Only the first ${room} files were added. The limit is ${MAX_FILES} at a time.`,
        );
      else setNotice(null);
      let total = itemsRef.current.reduce((n, it) => n + it.file.size, 0);
      const accepted: File[] = [];
      for (const f of incoming.slice(0, room)) {
        if (total + f.size > MAX_TOTAL_BYTES) {
          setNotice("Some files were not added: together they would be over 2 GB, more than a browser tab can safely hold. Convert these first, then add the rest.");
          break;
        }
        total += f.size;
        accepted.push(f);
      }
      if (!accepted.length) return;
      track("files_added", { tool: tool?.slug ?? "convert", count: accepted.length });
      const fresh: Item[] = accepted.map((file) => ({
        id: uid(),
        file,
        format: null,
        mismatch: false,
        toolSlug: tool?.slug ?? null,
        settings: initialSettings(tool),
        status: "validating",
        progress: null,
        results: [],
      }));
      setItems((list) => [...list, ...fresh]);
      setAnnouncement(
        `${fresh.length} file${fresh.length === 1 ? "" : "s"} added.`,
      );

      for (const it of fresh) {
        // If the bytes can't be read for detection, fall back to the extension; the engine still
        // validates the real content when it runs.
        const det = await detectFile(it.file).catch(() => {
          const byExt = formatFromExtension(extensionOf(it.file.name));
          return { format: byExt, mismatch: false, extensionFormat: byExt };
        });
        const previewUrl =
          isImage(det.format) && it.file.size < previewLimitBytes()
            ? URL.createObjectURL(it.file)
            : undefined;
        if (tool) {
          const ok = acceptsFormat(tool, det.format);
          const big = ok ? sizeProblem(tool, it.file.size) : null;
          if (!ok) report("unsupported_file", undefined, { tool: tool.slug, format: det.format ?? "unknown" });
          update(it.id, {
            memoryHint: ok && !big ? (memoryWarning(tool, it.file.size) ?? undefined) : undefined,
            format: det.format,
            mismatch: det.mismatch,
            previewUrl,
            status: ok && !big ? "ready" : "unsupported",
            tooLarge: !!big,
            error: big
              ? big
              : ok
                ? undefined
                : `${tool.title} accepts ${tool.inputs.map((f) => FORMATS[f]?.label).join(", ")} files. This looks like ${det.format ? (FORMATS[det.format]?.label ?? det.format.toUpperCase()) : "an unknown type"}.`,
          });
        } else {
          const candidates = toolsForInput(det.format);
          const preferred = det.format ? DEFAULT_TARGET[det.format] : undefined;
          const chosen =
            candidates.find((t) => t.slug === preferred) ?? candidates[0];
          // Start loading what this file will need now, while the connection is there.
          warmEngine(chosen);
          warmEngine(getTool("create-zip"));
          if (det.format === "pdf") warmEngine(getTool("merge-pdf"));
          const soon = det.format
            ? TOOLS.find(
                (t) => t.status === "soon" && t.inputs.includes(det.format!),
              )
            : undefined;
          const big = sizeProblem(chosen, it.file.size);
          if (!chosen) report("unsupported_file", undefined, { tool: "convert", format: det.format ?? "unknown" });
          update(it.id, {
            memoryHint: chosen && !big ? (memoryWarning(chosen, it.file.size) ?? undefined) : undefined,
            format: det.format,
            mismatch: det.mismatch,
            previewUrl,
            toolSlug: chosen?.slug ?? null,
            settings: initialSettings(chosen),
            status: chosen && !big ? "ready" : "unsupported",
            tooLarge: !!big,
            error: big
              ? big
              : chosen
                ? undefined
                : soon
                  ? `${soon.title} is coming soon. You can still bundle this file into a ZIP.`
                  : `${det.format ? FORMATS[det.format]?.label + " files aren't" : "This file type isn't"} supported yet. You can still bundle it into a ZIP.`,
          });
        }
        if (det.format === "pdf" && it.file.size < 150 * 1024 * 1024)
          probePdf(it.id, it.file);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tool, update],
  );

  // Load this page's engine while the browser is idle, so the tool still works if the connection drops.
  useEffect(() => {
    if (!tool) return;
    const warm = () => {
      warmEngine(tool);
      warmEngine(getTool("create-zip"));
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warm, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 1500);
    return () => clearTimeout(id);
  }, [tool]);

  // Settings from a shared link, validated against this tool. Applied after hydration so the
  // server HTML (default settings) and the first client render match.
  useEffect(() => {
    if (!tool) return;
    let live = true;
    // Inside the converter iframe the page's query string arrives by message, so this is async.
    pageSearch().then((search) => {
      const fromLink = settingsFromQuery(tool, search);
      if (live && Object.keys(fromLink).length) setToolSettings((s) => ({ ...s, ...fromLink }));
    });
    return () => {
      live = false;
    };
  }, [tool]);

  // Files handed over from another tool's result ("Continue with"): no re-upload, nothing stored.
  useEffect(() => {
    pageSearch().then(async (search) => {
      const id = search.get("from");
      if (!id) return sweepHandoffs();
      if (!isEmbedded()) window.history.replaceState(null, "", window.location.pathname);
      const files = await takeHandoff(id);
      if (files?.length) addFiles(files).then(() => hasEditor && setMode("files"));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switching to another tool (format selectors, reverse): files that the new tool can take
  // go with it, in memory. Files it cannot take are named instead of silently dropped.
  const switchRouter = useRouter();
  useEffect(() => {
    const onSwitch = (e: Event) => {
      const target = getTool((e as CustomEvent<{ slug: string }>).detail.slug);
      const current = itemsRef.current;
      if (!target || !current.length) return;
      // A file still being checked has no detected format yet: judge it by its extension.
      const formatOf = (i: Item) => i.format ?? (i.status === "validating" ? formatFromExtension(extensionOf(i.file.name)) : null);
      const keep = current.filter((i) => acceptsFormat(target, formatOf(i)));
      const left = current.length - keep.length;
      e.preventDefault();
      if (left) toast(`${left} file${left === 1 ? "" : "s"} can't be used in ${target.title}, so ${left === 1 ? "it stays" : "they stay"} here.`);
      if (keep.length) handoff(keep.map((i) => i.file)).then((id) => openPage(switchRouter, `/${target.slug}?from=${id}`));
      else openPage(switchRouter, `/${target.slug}`);
    };
    window.addEventListener("convero:switch-tool", onSwitch);
    // Inside the iframe the format selectors are on the page, which asks by message.
    const off = onParentMessage((m) => {
      if (m.t !== "switch-tool" || typeof m.slug !== "string" || !getTool(m.slug)) return;
      const e = new CustomEvent("convero:switch-tool", { detail: { slug: m.slug }, cancelable: true });
      if (window.dispatchEvent(e)) openPage(switchRouter, `/${m.slug}`);
    });
    return () => {
      window.removeEventListener("convero:switch-tool", onSwitch);
      off();
    };
  }, [switchRouter, toast]);

  // Page-wide drag and drop: files can be dropped anywhere on the page.
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) =>
      !!e.dataTransfer && [...e.dataTransfer.types].includes("Files");
    // Inside the iframe the page lifts the converter over the whole window while files are dragged,
    // so a drop anywhere lands here. It keeps it there while this side reports the drag is active.
    let lastPing = 0;
    const ping = (active: boolean) => {
      if (!isEmbedded()) return;
      if (active && Date.now() - lastPing < 250) return;
      lastPing = active ? Date.now() : 0;
      toParent({ t: "drag", active });
    };
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth++;
      setDragging(classifyDrag(e.dataTransfer!, tool));
      ping(true);
    };
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = "copy";
      ping(true);
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) {
        setDragging(false);
        ping(false);
      }
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      ping(false);
      addFiles([...(e.dataTransfer?.files ?? [])]);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [addFiles, tool]);

  // Tell the page whether the converter is in use, so decoration (the hero animation) can step aside.
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("convero:workspace", {
        detail: { active: items.length > 0 },
      }),
    );
  }, [items.length]);
  useEffect(
    () => () =>
      void window.dispatchEvent(
        new CustomEvent("convero:workspace", { detail: { active: false } }),
      ),
    [],
  );

  // Clipboard paste: images copied from screenshots or other apps.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      )
        return;
      const files = [...(e.clipboardData?.files ?? [])].map((f, i) =>
        f.name && f.name !== "image.png"
          ? f
          : new File(
              [f],
              `pasted-${Date.now()}-${i + 1}.${f.type.split("/")[1] || "bin"}`,
              { type: f.type },
            ),
      );
      if (files.length) {
        e.preventDefault();
        addFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles]);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  /* ------------------------------ running jobs ----------------------------- */

  const runItem = useCallback(
    async (id: string) => {
      const it = itemsRef.current.find((x) => x.id === id);
      const t = it?.toolSlug ? getTool(it.toolSlug) : undefined;
      if (!it || !t) return;
      const controller = new AbortController();
      controllers.current.set(id, controller);
      update(id, {
        status: "converting",
        progress: null,
        error: undefined,
        note: undefined,
        warning: undefined,
      });
      track("conversion_started", { tool: t.slug, engine: t.engine, format: it.format ?? undefined, sizeRange: sizeRange(it.file.size) });
      try {
        const res = await runTool(t, [it.file], it.settings, {
          signal: controller.signal,
          formats: [it.format],
          onProgress: (p) => update(id, { progress: p }),
        });
        if (controller.signal.aborted)
          throw new DOMException("Cancelled", "AbortError");
        const results = makeResults(res.outputs);
        update(id, (cur) => {
          revokeAll(cur.results);
          return { status: "completed", progress: 1, results, note: res.note, warning: res.warning };
        });
        pushRecent(t.slug);
        track("conversion_completed", { tool: t.slug, engine: t.engine, format: it.format ?? undefined, sizeRange: sizeRange(it.file.size) });
        setAnnouncement(`${it.file.name} converted.`);
      } catch (e) {
        const cancelled = e instanceof DOMException && e.name === "AbortError";
        if (!cancelled) {
          const props = { tool: t.slug, engine: t.engine, format: it.format ?? undefined, sizeRange: sizeRange(it.file.size) };
          track("conversion_failed", props);
          const kind = issueKind(e);
          if (kind) report(kind, e, props);
        }
        update(id, {
          status: cancelled ? "cancelled" : "failed",
          progress: null,
          error: cancelled ? undefined : describeError(e),
        });
        setAnnouncement(
          cancelled
            ? `${it.file.name} cancelled.`
            : `${it.file.name} failed. ${describeError(e)}`,
        );
      } finally {
        controllers.current.delete(id);
        started.current.delete(id);
      }
    },
    [update],
  );

  // Simple queue: start queued jobs while fewer than CONCURRENCY are running.
  useEffect(() => {
    let slots = deviceConcurrency() - started.current.size;
    for (const it of items) {
      if (slots <= 0) break;
      if (it.status === "queued" && !started.current.has(it.id)) {
        started.current.add(it.id);
        slots--;
        runItem(it.id);
      }
    }
  }, [items, runItem]);

  const runnable = (it: Item) =>
    !!it.toolSlug && ["ready", "failed", "cancelled"].includes(it.status);

  const convertAll = () => {
    setItems((list) =>
      list.map((it) =>
        runnable(it)
          ? {
              ...it,
              status: "queued",
              progress: null,
              error: undefined,
              settings:
                tool && tool.mode === "each" ? toolSettings : it.settings,
            }
          : it,
      ),
    );
  };

  const convertOne = (id: string) => {
    update(id, (it) => ({
      status: "queued",
      progress: null,
      error: undefined,
      settings: tool && tool.mode === "each" ? toolSettings : it.settings,
    }));
  };

  const cancel = (id: string) => {
    controllers.current.get(id)?.abort();
    update(id, (it) => (it.status === "queued" ? { status: "cancelled" } : {}));
  };

  const remove = (id: string) => {
    controllers.current.get(id)?.abort();
    setItems((list) => {
      const it = list.find((x) => x.id === id);
      if (it) {
        revokeAll(it.results);
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      }
      return list.filter((x) => x.id !== id);
    });
  };

  // Browsers block window.confirm in a cross-origin iframe, so the converter asks in its own dialog.
  const [confirmClear, setConfirmClear] = useState(false);
  const clearAll = (confirmed = false) => {
    const pending =
      itemsRef.current.some((i) => i.results.some((r) => !r.downloaded)) ||
      (combine?.results.some((r) => !r.downloaded) ?? false);
    if (pending && !confirmed) return setConfirmClear(true);
    setConfirmClear(false);
    controllers.current.forEach((c) => c.abort());
    itemsRef.current.forEach((it) => {
      revokeAll(it.results);
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
    if (combine) revokeAll(combine.results);
    setItems([]);
    setCombine(null);
    setNotice(null);
  };

  const move = (id: string, dir: -1 | 1) => {
    setItems((list) => {
      const i = list.findIndex((x) => x.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const combineController = useRef<AbortController | null>(null);
  const runCombine = async (t: Tool, settings: Settings) => {
    const eligible = itemsRef.current.filter(
      (it) => it.status !== "validating" && acceptsFormat(t, it.format),
    );
    if (t.minFiles && eligible.length < t.minFiles) {
      setNotice(`${t.title} needs at least ${t.minFiles} files.`);
      return;
    }
    if (!eligible.length) return;
    if (combine) revokeAll(combine.results);
    const controller = new AbortController();
    combineController.current = controller;
    const inputBytes = eligible.reduce((n, it) => n + it.file.size, 0);
    track("conversion_started", { tool: t.slug, engine: t.engine, count: eligible.length });
    setCombine({
      toolSlug: t.slug,
      status: "converting",
      progress: null,
      results: [],
      inputBytes,
    });
    try {
      const res = await runTool(
        t,
        eligible.map((i) => i.file),
        settings,
        {
          signal: controller.signal,
          formats: eligible.map((i) => i.format),
          onProgress: (p) => setCombine((c) => (c ? { ...c, progress: p } : c)),
        },
      );
      setCombine({
        toolSlug: t.slug,
        status: "completed",
        progress: 1,
        results: makeResults(res.outputs),
        note: res.note,
        warning: res.warning,
        inputBytes,
      });
      pushRecent(t.slug);
      track("conversion_completed", { tool: t.slug, engine: t.engine, count: res.outputs.length });
      setAnnouncement(`${t.title} finished.`);
    } catch (e) {
      const cancelled = e instanceof DOMException && e.name === "AbortError";
      setCombine({
        toolSlug: t.slug,
        status: cancelled ? "cancelled" : "failed",
        progress: null,
        error: cancelled ? undefined : describeError(e),
        results: [],
        inputBytes,
      });
      if (!cancelled) {
        const props = { tool: t.slug, engine: t.engine, count: eligible.length };
        track("conversion_failed", props);
        const kind = issueKind(e);
        if (kind) report(kind, e, props);
      }
      setAnnouncement(
        cancelled ? "Cancelled." : `${t.title} failed. ${describeError(e)}`,
      );
    }
  };

  /* ------------------------------- downloads ------------------------------ */

  const markDownloaded = (ids: string[]) => {
    const set = new Set(ids);
    setItems((list) =>
      list.map((it) =>
        it.results.some((r) => set.has(r.id))
          ? {
              ...it,
              results: it.results.map((r) =>
                set.has(r.id) ? { ...r, downloaded: true } : r,
              ),
            }
          : it,
      ),
    );
    setCombine((c) =>
      c
        ? {
            ...c,
            results: c.results.map((r) =>
              set.has(r.id) ? { ...r, downloaded: true } : r,
            ),
          }
        : c,
    );
  };

  const downloadOne = (r: ResultFile) => {
    downloadBlob(r.blob, r.name);
    track("download_initiated", { tool: tool?.slug ?? "convert", format: r.format, count: 1 });
    markDownloaded([r.id]);
    toast(`Downloaded ${r.name}`);
  };

  const allResults = useMemo(
    () => [...items.flatMap((i) => i.results), ...(combine?.results ?? [])],
    [items, combine],
  );
  const [zipping, setZipping] = useState(false);
  const downloadMany = async (list: ResultFile[]) => {
    if (list.length === 1) return downloadOne(list[0]);
    setZipping(true);
    try {
      const { buildZip } = await import("@/lib/engines/zip");
      const blob = await buildZip(
        list.map((r) => ({ name: r.name, blob: r.blob })),
        1,
      );
      downloadBlob(
        blob,
        `convero-${new Date().toISOString().slice(0, 10)}.zip`,
      );
      markDownloaded(list.map((r) => r.id));
      track("download_initiated", { tool: tool?.slug ?? "convert", format: "zip", count: list.length });
      toast(`Downloaded ${list.length} files as a ZIP`);
    } catch (e) {
      setNotice(describeError(e));
      report(issueKind(e) === "engine_load_failed" ? "engine_load_failed" : "download_failed", e, { engine: "zip", count: list.length });
    } finally {
      setZipping(false);
    }
  };
  const downloadAll = () => downloadMany(allResults);

  // Warn before leaving with active jobs or results that were never downloaded.
  const busy =
    items.some((i) => i.status === "converting" || i.status === "queued") ||
    combine?.status === "converting";
  const unsaved = allResults.some((r) => !r.downloaded);
  // Inside the iframe the page warns instead: it knows when it is being left.
  useEffect(() => {
    toParent({ t: "state", active: items.length > 0, busy: !!busy, unsaved });
  }, [items.length, busy, unsaved]);
  useEffect(() => {
    if ((!busy && !unsaved) || isEmbedded()) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [busy, unsaved]);

  // In-app links skip beforeunload, so ask before a link click leaves unfinished or unsaved work.
  // The format switcher carries files itself and is not a link.
  useEffect(() => {
    if ((!busy && !unsaved) || isEmbedded()) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      const msg = busy
        ? "Files are still being converted. Leave this page and stop them?"
        : "Some results have not been downloaded. Leave this page and lose them?";
      if (!window.confirm(msg)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [busy, unsaved]);

  // Release object URLs when the workspace unmounts.
  useEffect(
    () => () => {
      itemsRef.current.forEach((it) => {
        revokeAll(it.results);
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      controllers.current.forEach((c) => c.abort());
    },
    [],
  );

  /* -------------------------------- render -------------------------------- */

  const readyCount = items.filter(runnable).length;
  // Name the operation: one tool for every ready file gets its own label ("Convert 3 files to PNG").
  const readyTools = [...new Set(items.filter(runnable).map((i) => i.toolSlug))];
  const onlyTool = readyTools.length === 1 ? getTool(readyTools[0]!) : undefined;
  const runButtonLabel = onlyTool
    ? runLabel(onlyTool, readyCount)
    : readyCount > 1
      ? `Convert ${readyCount} files`
      : "Convert";
  // Once there is something to download and nothing left to run, Download becomes the primary action.
  const downloadFirst =
    allResults.length > 0 &&
    readyCount === 0 &&
    !busy &&
    combine?.status !== "converting";
  const dialogItem = items.find((i) => i.id === dialogFor);
  const dialogTool = dialogItem?.toolSlug
    ? getTool(dialogItem.toolSlug)
    : undefined;

  const combineOptions: Tool[] = useMemo(() => {
    if (!universal || !items.length) return [];
    const usable = items.filter((i) => i.status !== "validating");
    if (!usable.length) return [];
    const list: Tool[] = [];
    const all = (pred: (f: string | null) => boolean) =>
      usable.every((i) => pred(i.format));
    if (usable.length >= 2 && all((f) => f === "pdf"))
      list.push(getTool("merge-pdf")!);
    if (all((f) => !!f && IMAGE_INPUTS.includes(f)))
      list.push(getTool("images-to-pdf")!);
    list.push(getTool("create-zip")!);
    return list;
  }, [items, universal]);

  const accept = tool ? acceptAttribute(tool) : undefined;
  const empty = items.length === 0;
  const allDone =
    !empty &&
    items.every((i) => i.status === "completed") &&
    (!combine || combine.status === "completed");
  // The drop zone is the whole empty workspace (not the editor tab of developer tools).
  const showDrop = empty && !(hasEditor && mode === "editor");

  return (
    <section
      aria-label={tool ? `${tool.title} workspace` : "File converter"}
      className={cn(
        "relative rounded-xl bg-surface text-fg transition-[border-color,background-color,box-shadow] duration-150",
        showDrop
          ? "border border-line p-2 shadow-[0_1px_2px_rgb(17_17_17/0.04),0_12px_32px_-20px_rgb(17_17_17/0.18)] sm:p-2.5"
          : "border border-line",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple={!tool || tool.mode === "combine" || tool.mode === "each"}
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          // Choosing files on an editor tool (JSON, CSV) switches it to file mode.
          addFiles([...(e.target.files ?? [])]).then(() => hasEditor && setMode("files"));
          e.target.value = "";
        }}
      />
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {dragging && (!showDrop || isEmbedded()) && (
        <div className="vv-cover pointer-events-none fixed inset-0 z-50 grid place-items-center bg-white/80 p-4 backdrop-blur-sm animate-fade-in sm:p-6">
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-brand bg-brand-subtle/60">
            <span className="grid size-14 place-items-center rounded-full bg-brand text-white">
              <Upload size={28} aria-hidden="true" />
            </span>
            <p className="text-h2-sm text-fg">
              {dragging === "invalid"
                ? "These files can't be used here"
                : "Release to add files"}
            </p>
          </div>
        </div>
      )}

      {hasEditor && (
        <div
          role="tablist"
          aria-label="Input method"
          className="flex gap-1 border-b border-line px-3 pt-2"
        >
          {(
            [
              ["editor", "Editor"],
              ["files", items.length ? `Files (${items.length})` : "Files"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "relative h-11 px-3 text-sm font-semibold transition-colors duration-[120ms]",
                mode === m
                  ? "text-fg after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                  : "text-fg-2 hover:text-fg",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {hasEditor && mode === "editor" && tool ? (
        <DevEditor
          tool={tool}
          values={toolSettings}
          onChange={(k, v) => setToolSettings((s) => ({ ...s, [k]: v }))}
        />
      ) : empty ? (
        <DropTarget
          tool={tool}
          dragging={dragging}
          onPick={() => (track("file_picker_opened", { tool: tool?.slug }), inputRef.current?.click())}
          onSample={
            tool && samplesFor(tool).length
              ? () =>
                  loadSamples(samplesFor(tool))
                    .then((files) => (track("sample_used", { tool: tool.slug }), addFiles(files)))
                    .then(() => hasEditor && setMode("files"))
                    .catch(() => toast("The sample file could not be loaded. Check your connection and try again."))
              : undefined
          }
        />
      ) : (
        <div>
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
            <h2 className="tabular mr-auto text-body font-semibold">
              {items.length} file{items.length === 1 ? "" : "s"}
              <span className="ml-2 text-sm font-normal text-fg-3">
                {formatBytes(items.reduce((n, i) => n + i.file.size, 0))}
              </span>
            </h2>
            {universal && (
              <BulkTarget
                items={items}
                onPick={(map) =>
                  setItems((list) =>
                    list.map((it) =>
                      map.has(it.id)
                        ? {
                            ...it,
                            toolSlug: map.get(it.id)!.slug,
                            settings: initialSettings(map.get(it.id)),
                            status:
                              it.status === "completed" ? "ready" : it.status,
                          }
                        : it,
                    ),
                  )
                }
              />
            )}
            <Button onClick={() => (track("file_picker_opened", { tool: tool?.slug }), inputRef.current?.click())}>
              <Plus size={16} aria-hidden="true" /> Add files
            </Button>
            <Button variant="ghost" onClick={() => clearAll()}>
              {allDone ? (
                <>
                  <RefreshCw size={16} aria-hidden="true" /> Convert another file
                </>
              ) : (
                "Clear all"
              )}
            </Button>
          </div>

          {(notice || offline) && (
            <div className="space-y-2 px-4 pt-3 sm:px-5">
              {offline && (
                <p className="flex items-center gap-2 rounded-md bg-sunken px-3 py-2 text-meta text-fg-2">
                  <WifiOff size={16} aria-hidden="true" /> You are offline.
                  Tools that run in your browser keep working.
                </p>
              )}
              {notice && (
                <p
                  role="status"
                  className="flex items-center gap-2 rounded-md bg-warn-soft px-3 py-2 text-meta text-warn"
                >
                  <CircleAlert size={16} aria-hidden="true" /> {notice}
                  <button
                    type="button"
                    className="ml-auto"
                    onClick={() => setNotice(null)}
                    aria-label="Dismiss"
                  >
                    <X size={14} />
                  </button>
                </p>
              )}
            </div>
          )}

          <ul className="divide-y divide-line">
            {items.map((it, index) => (
              <FileRow
                key={it.id}
                item={it}
                index={index}
                count={items.length}
                universal={universal}
                orderable={!!tool && tool.mode === "combine"}
                onTool={(slug) => {
                  const t = getTool(slug);
                  warmEngine(t);
                  update(it.id, (cur) => {
                    revokeAll(cur.results);
                    // A different engine has a different size limit (a ZIP can hold what audio cannot decode).
                    const big = sizeProblem(t, cur.file.size);
                    return {
                      toolSlug: slug,
                      settings: initialSettings(t),
                      status: big ? "unsupported" : "ready",
                      tooLarge: !!big,
                      memoryHint: big ? undefined : (memoryWarning(t, cur.file.size) ?? undefined),
                      results: [],
                      note: undefined,
                      error: big ?? undefined,
                    };
                  });
                }}
                onSettings={() => setDialogFor(it.id)}
                onConvert={() => convertOne(it.id)}
                onCancel={() => cancel(it.id)}
                onRemove={() => remove(it.id)}
                onMove={(d) => move(it.id, d)}
                onDownload={downloadOne}
                onDownloadMany={downloadMany}
                showConvert={!tool || tool.mode === "each"}
              />
            ))}
          </ul>

          {tool && tool.settings.length > 0 && (
            <div className="border-t border-line px-4 py-5 sm:px-5">
              <div className="mb-4 flex items-center gap-2">
                <SlidersHorizontal
                  size={16}
                  className="text-fg-2"
                  aria-hidden="true"
                />
                <h3 className="text-body font-semibold">Options</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto"
                  onClick={() => setToolSettings(initialSettings(tool))}
                >
                  Reset
                </Button>
              </div>
              {(() => {
                const first = items.find(
                  (i) =>
                    i.status !== "unsupported" && acceptsFormat(tool, i.format),
                );
                return (
                  <ToolAssist
                    tool={tool}
                    file={first?.file}
                    preview={first?.previewUrl}
                    values={toolSettings}
                    onChange={(k, v) =>
                      setToolSettings((s) => ({ ...s, [k]: v }))
                    }
                  />
                );
              })()}
              <SettingsFields
                defs={tool.settings}
                values={toolSettings}
                onChange={(k, v) => setToolSettings((s) => ({ ...s, [k]: v }))}
              />
            </div>
          )}

          {combine && (
            <CombineCard
              job={combine}
              onDownload={downloadOne}
              onDownloadMany={downloadMany}
              onCancel={() => combineController.current?.abort()}
            />
          )}

          <div className="flex flex-col gap-3 border-t border-line px-4 py-4 sm:flex-row sm:items-center sm:px-5">
            {universal && combineOptions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-meta text-fg-3">Or combine all:</span>
                {combineOptions.map((t) => (
                  <Button
                    key={t.slug}
                    disabled={combine?.status === "converting"}
                    onClick={() => runCombine(t, initialSettings(t))}
                  >
                    {t.slug === "create-zip" ? (
                      <FileArchive size={16} aria-hidden="true" />
                    ) : (
                      <FileText size={16} aria-hidden="true" />
                    )}
                    {t.action}
                  </Button>
                ))}
              </div>
            )}
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
              {allResults.length > 0 && (
                <Button
                  variant={downloadFirst ? "primary" : "secondary"}
                  size="lg"
                  onClick={downloadAll}
                  loading={zipping}
                >
                  {!zipping && <Download size={20} aria-hidden="true" />}
                  {allResults.length === 1
                    ? "Download"
                    : `Download all (${allResults.length}) as ZIP`}
                </Button>
              )}
              {tool?.mode === "combine" ? (
                <Button
                  variant={downloadFirst ? "secondary" : "primary"}
                  size="lg"
                  data-testid="run"
                  onClick={() => runCombine(tool, toolSettings)}
                  loading={combine?.status === "converting"}
                  disabled={
                    items.filter((i) => acceptsFormat(tool, i.format)).length <
                    (tool.minFiles ?? 1)
                  }
                >
                  {combine?.status === "completed"
                    ? `${tool.action} again`
                    : tool.title}
                </Button>
              ) : (
                (readyCount > 0 || !downloadFirst) && (
                  <Button
                    variant={downloadFirst ? "secondary" : "primary"}
                    size="lg"
                    data-testid="run"
                    onClick={convertAll}
                    disabled={readyCount === 0}
                    loading={busy && readyCount === 0}
                  >
                    {busy && readyCount === 0
                      ? "Working"
                      : runButtonLabel}
                  </Button>
                )
              )}
            </div>
          </div>
          {tool?.mode === "combine" &&
            tool.inputs.includes("pdf") &&
            items.some((i) => i.pages != null) && (
              <p className="tabular -mt-2 px-5 pb-4 text-right text-meta text-fg-3">
                {items.reduce((n, i) => n + (i.pages ?? 0), 0)} pages in total,
                in the order shown
              </p>
            )}
          {tool?.mode === "combine" &&
            tool.minFiles &&
            items.length < tool.minFiles && (
              <p className="px-5 pb-4 text-right text-meta text-fg-3">
                Add at least {tool.minFiles} files.
              </p>
            )}
        </div>
      )}

      {confirmClear && (
        <ConfirmDialog
          title="Remove all files?"
          body="Converted results you haven't downloaded will be lost."
          confirmLabel="Remove all"
          onConfirm={() => clearAll(true)}
          onCancel={() => setConfirmClear(false)}
        />
      )}
      {dialogItem && dialogTool && (
        <SettingsDialog
          tool={dialogTool}
          fileName={dialogItem.file.name}
          initial={dialogItem.settings}
          sameToolCount={
            items.filter((i) => i.toolSlug === dialogTool.slug).length
          }
          onClose={() => setDialogFor(null)}
          onApply={(settings, all) => {
            setItems((list) =>
              list.map((it) =>
                it.id === dialogItem.id ||
                (all && it.toolSlug === dialogTool.slug)
                  ? {
                      ...it,
                      settings,
                      status: it.status === "completed" ? "ready" : it.status,
                    }
                  : it,
              ),
            );
            setDialogFor(null);
          }}
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------------ */

function BulkTarget({
  items,
  onPick,
}: {
  items: Item[];
  onPick: (map: Map<string, Tool>) => void;
}) {
  const usable = items.filter(
    (i) => i.format && toolsForInput(i.format).length,
  );
  const options = useMemo(() => {
    if (usable.length < 2) return [];
    const key = (t: Tool) =>
      t.kind === "convert" ? `to:${t.output}` : `do:${t.slug}`;
    const sets = usable.map(
      (i) => new Map(toolsForInput(i.format).map((t) => [key(t), t])),
    );
    const shared = [...sets[0].keys()].filter((k) =>
      sets.every((s) => s.has(k)),
    );
    return shared.map((k) => ({
      key: k,
      label: k.startsWith("to:")
        ? `Convert all to ${FORMATS[k.slice(3)]?.label}`
        : `${sets[0].get(k)!.action} all`,
      sets,
    }));
  }, [usable]);
  if (!options.length) return null;
  return (
    <select
      aria-label="Set the same action for all files"
      className="h-10 rounded-md border border-line-strong bg-surface px-3 text-sm font-semibold hover:border-fg/30"
      value=""
      onChange={(e) => {
        const opt = options.find((o) => o.key === e.target.value);
        if (!opt) return;
        const map = new Map<string, Tool>();
        usable.forEach((it, i) => map.set(it.id, opt.sets[i].get(opt.key)!));
        onPick(map);
      }}
    >
      <option value="">Set output for all</option>
      {options.map((o) => (
        <option key={o.key} value={o.key}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function StatusBadge({ item }: { item: Item }) {
  const map = {
    validating: {
      text: "Checking",
      cls: "bg-sunken text-fg-2",
      icon: <LoaderCircle size={14} className="animate-spin" />,
    },
    ready: { text: "Ready", cls: "bg-sunken text-fg-2", icon: null },
    unsupported: {
      text: item.tooLarge ? "Too large" : "Not supported",
      cls: "bg-warn-soft text-warn",
      icon: <Ban size={14} />,
    },
    queued: { text: "Queued", cls: "bg-sunken text-fg-2", icon: null },
    converting: {
      text:
        item.progress != null
          ? `${Math.round(item.progress * 100)}%`
          : "Converting",
      cls: "bg-brand-subtle text-fg",
      icon: <LoaderCircle size={14} className="animate-spin text-brand" />,
    },
    completed: item.warning
      ? {
          text: "Over target",
          cls: "bg-warn-soft text-warn",
          icon: <CircleAlert size={14} />,
        }
      : {
          text: "Done",
          cls: "bg-success-soft text-success",
          icon: <CircleCheck size={14} />,
        },
    failed: {
      text: "Failed",
      cls: "bg-danger-soft text-danger",
      icon: <CircleAlert size={14} />,
    },
    cancelled: {
      text: "Cancelled",
      cls: "bg-sunken text-fg-2",
      icon: <X size={14} />,
    },
  }[item.status];
  return (
    <span
      key={item.status}
      className={cn(
        "tabular inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-sm px-2 text-meta font-semibold",
        map.cls,
        item.status === "completed" &&
          "motion-safe:animate-[pop_220ms_cubic-bezier(.34,1.56,.64,1)]",
      )}
    >
      {map.icon}
      {map.text}
    </span>
  );
}

function Thumb({
  url,
  format,
  name,
}: {
  url?: string;
  format: string | null;
  name: string;
}) {
  // Fall back to the format icon when the browser can't decode the preview.
  const [failed, setFailed] = useState(false);
  if (url && !failed)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        onError={() => setFailed(true)}
        className="size-11 shrink-0 rounded-md border border-line bg-[conic-gradient(#eee_25%,#fff_0_50%,#eee_0_75%,#fff_0)] bg-[length:10px_10px] object-cover"
      />
    );
  const ext = name.includes(".") ? name.split(".").pop()! : "";
  return (
    <span className="grid size-11 shrink-0 place-items-center">
      <FileIcon
        format={format}
        label={format ? undefined : ext || "?"}
        size={34}
      />
    </span>
  );
}

function FileRow({
  item,
  index,
  count,
  universal,
  orderable,
  showConvert,
  onTool,
  onSettings,
  onConvert,
  onCancel,
  onRemove,
  onMove,
  onDownload,
  onDownloadMany,
}: {
  item: Item;
  index: number;
  count: number;
  universal: boolean;
  orderable: boolean;
  showConvert: boolean;
  onTool: (slug: string) => void;
  onSettings: () => void;
  onConvert: () => void;
  onCancel: () => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onDownload: (r: ResultFile) => void;
  onDownloadMany: (list: ResultFile[]) => void;
}) {
  const fmt = item.format ? FORMATS[item.format] : undefined;
  const candidates = universal ? toolsForInput(item.format) : [];
  const t = item.toolSlug ? getTool(item.toolSlug) : undefined;
  const active = item.status === "converting" || item.status === "queued";

  return (
    <li className="px-4 py-3 animate-row-in sm:px-5">
      <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
        {orderable && (
          <div className="flex flex-col">
            <button
              type="button"
              onClick={() => onMove(-1)}
              disabled={index === 0}
              className="grid size-6 place-items-center rounded text-fg-3 hover:bg-sunken disabled:opacity-30"
              aria-label={`Move ${item.file.name} up`}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              onClick={() => onMove(1)}
              disabled={index === count - 1}
              className="grid size-6 place-items-center rounded text-fg-3 hover:bg-sunken disabled:opacity-30"
              aria-label={`Move ${item.file.name} down`}
            >
              <ArrowDown size={14} />
            </button>
          </div>
        )}
        <Thumb
          url={item.previewUrl}
          format={item.format}
          name={item.file.name}
        />
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-sm font-semibold">
            <FileName name={item.file.name} />
          </p>
          <p className="tabular text-meta text-fg-3">
            {fmt?.label ?? "Unknown"} · {formatBytes(item.file.size)}
            {item.pages != null &&
              ` · ${item.pages} ${item.pages === 1 ? "page" : "pages"}`}
            {item.mismatch && (
              <span className="text-warn">
                {" "}
                · extension doesn&apos;t match contents
              </span>
            )}
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          {universal && candidates.length > 0 && (
            <FormatPicker
              options={candidates}
              value={item.toolSlug ?? null}
              onChange={onTool}
              disabled={active}
              fileName={item.file.name}
            />
          )}
          {universal && t && t.settings.length > 0 && (
            <button
              type="button"
              onClick={onSettings}
              disabled={active}
              className={buttonClass({
                variant: "secondary",
                size: "icon",
                className: "size-10 text-fg-2",
              })}
              aria-label={`Options for ${item.file.name}`}
            >
              <SlidersHorizontal size={16} />
            </button>
          )}
          <StatusBadge item={item} />
          {showConvert &&
            (item.status === "ready" ||
              item.status === "failed" ||
              item.status === "cancelled" ||
              item.status === "completed") &&
            t && (
              <button
                type="button"
                onClick={onConvert}
                className={buttonClass({ variant: "ghost", size: "icon" })}
                aria-label={
                  item.status === "ready"
                    ? `${runLabel(t, 1)}: ${item.file.name}`
                    : `${runLabel(t, 1)} again: ${item.file.name}`
                }
                title={
                  item.status === "ready"
                    ? runLabel(t, 1)
                    : `${runLabel(t, 1)} again`
                }
              >
                <RefreshCw size={16} />
              </button>
            )}
          {active ? (
            <button
              type="button"
              onClick={onCancel}
              className={buttonClass({ variant: "ghost", size: "icon" })}
              aria-label={`Cancel ${item.file.name}`}
              title="Cancel"
            >
              <X size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onRemove}
              className={buttonClass({ variant: "ghost", size: "icon" })}
              aria-label={`Remove ${item.file.name}`}
              title="Remove"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {item.status === "converting" && (
        <div
          className="mt-3 h-1 overflow-hidden rounded-full bg-sunken"
          role="progressbar"
          aria-label={`Converting ${item.file.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={
            item.progress != null ? Math.round(item.progress * 100) : undefined
          }
        >
          {item.progress != null ? (
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-200"
              style={{ width: `${Math.max(4, item.progress * 100)}%` }}
            />
          ) : (
            <div className="h-full w-1/3 animate-[indeterminate_1.2s_ease-in-out_infinite] rounded-full bg-brand" />
          )}
        </div>
      )}

      {item.memoryHint && (item.status === "ready" || item.status === "queued" || item.status === "converting") && (
        <p className="mt-2 flex items-start gap-2 text-meta text-warn sm:ml-14">
          <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{item.memoryHint}</span>
        </p>
      )}

      {(item.status === "failed" || item.status === "unsupported") &&
        item.error && (
          <p
            className="mt-2 flex flex-wrap items-start gap-x-2 gap-y-1 text-meta text-danger sm:ml-14"
            role={item.status === "failed" ? "alert" : undefined}
          >
            <CircleAlert
              size={16}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              {item.error}
              {item.status === "unsupported" && !universal && (
                <>
                  {" "}
                  <Link href="/" className="underline">
                    Try the universal converter
                  </Link>
                </>
              )}
            </span>
            {item.status === "failed" && t && (
              <button
                type="button"
                onClick={onConvert}
                className="rounded-sm font-semibold text-fg underline underline-offset-2 hover:text-brand"
              >
                Try again
              </button>
            )}
          </p>
        )}

      {item.status === "completed" && (
        <ResultList
          fromSlug={item.toolSlug}
          results={item.results}
          inputSize={item.file.size}
          inputPreview={isImage(item.format) ? item.previewUrl : undefined}
          note={item.note}
          warning={item.warning}
          onDownload={onDownload}
          onDownloadMany={onDownloadMany}
        />
      )}
    </li>
  );
}

/** Pixel size of an image result, read from the output itself. */
function ImageDims({ url }: { url: string }) {
  const [dims, setDims] = useState<string | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setDims(`${img.naturalWidth} × ${img.naturalHeight} px`);
    img.src = url;
    return () => {
      img.onload = null;
    };
  }, [url]);
  return dims ? <> · {dims}</> : null;
}

/** Copy a result: PNG images as images, text formats as text. Hidden where the browser can't. */
function CopyResult({ r }: { r: ResultFile }) {
  const toast = useToast();
  const isText = ["json", "csv", "txt"].includes(r.format) && r.blob.size < 5_000_000;
  const isPng = r.format === "png" && typeof ClipboardItem !== "undefined";
  if ((!isText && !isPng) || typeof navigator === "undefined" || !navigator.clipboard) return null;
  const copy = async () => {
    try {
      if (isText) await navigator.clipboard.writeText(await r.blob.text());
      else await navigator.clipboard.write([new ClipboardItem({ "image/png": r.blob })]);
      toast("Copied to clipboard");
    } catch {
      toast("Copy is blocked in this browser. Download the file instead.", "error");
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={buttonClass({ variant: "ghost", size: "icon" })}
      aria-label={`Copy ${r.name} to clipboard`}
      title="Copy to clipboard"
    >
      <Copy size={16} aria-hidden="true" />
    </button>
  );
}

function SizeDelta({ before, after }: { before: number; after: number }) {
  const diff = (after - before) / before;
  if (!Number.isFinite(diff)) return null;
  const pct = Math.round(Math.abs(diff) * 100);
  if (pct === 0) return <span className="text-fg-3">same size</span>;
  return diff < 0 ? (
    <span className="font-medium text-success">{pct}% smaller</span>
  ) : (
    <span className="font-medium text-warn">{pct}% larger</span>
  );
}

function ResultList({
  fromSlug,
  results,
  inputSize,
  inputPreview,
  note,
  warning,
  onDownload,
  onDownloadMany,
}: {
  fromSlug?: string | null;
  results: ResultFile[];
  inputSize: number;
  inputPreview?: string;
  note?: string;
  warning?: boolean;
  onDownload: (r: ResultFile) => void;
  onDownloadMany: (list: ResultFile[]) => void;
}) {
  const single = results.length === 1;
  const router = useRouter();
  const [showAll, setShowAll] = useState(false);
  // Send one result to another tool, in memory.
  const continueWith = (r: ResultFile, slug: string) => {
    const file = new File([r.blob], r.name.slice(r.name.lastIndexOf("/") + 1), {
      type: r.blob.type || FORMATS[r.format]?.mime || "",
    });
    track("next_action_selected", { tool: slug, format: r.format });
    handoff([file]).then((id) => openPage(router, `/${slug}?from=${id}`));
  };
  const nextTools = (format: string) =>
    AVAILABLE_TOOLS.filter(
      (t) =>
        t.slug !== fromSlug &&
        acceptsFormat(t, format) &&
        // "Convert to PNG" only where no specific "X to PNG" tool exists for this format.
        !(t.destination && AVAILABLE_TOOLS.some((p) => !p.destination && p.inputs.length === 1 && p.inputs[0] === format && p.output === t.output)),
    );
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const togglePick = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  // Keep files from the same folder together (ZIP extraction).
  const ordered = results.some((r) => r.name.includes("/"))
    ? [...results].sort((a, b) => a.name.localeCompare(b.name))
    : results;
  const visible = showAll ? ordered : ordered.slice(0, 6);
  return (
    <div className="mt-3 rounded-lg border border-line bg-sunken p-2 sm:ml-14">
      {note && (
        <p
          className={cn(
            "mb-2 flex items-start gap-2 px-2 pt-1 text-meta",
            warning ? "font-semibold text-warn" : "text-fg-2",
          )}
        >
          <CircleAlert
            size={16}
            className={cn("mt-0.5 shrink-0", warning ? "text-warn" : "text-fg-3")}
            aria-hidden="true"
          />
          {note}
        </p>
      )}
      {single && inputPreview && isImage(results[0].format) && (
        <CompareSlider before={inputPreview} after={results[0].url} />
      )}
      {single &&
        ["json", "csv", "txt"].includes(results[0].format) &&
        results[0].blob.size < 5_000_000 && (
          <TextPreview blob={results[0].blob} format={results[0].format} />
        )}
      {!single && (
        <div className="mb-1 flex flex-wrap items-center gap-2 px-1 pb-1 pt-0.5">
          <span className="tabular text-meta text-fg-3">
            {results.length} files ·{" "}
            {formatBytes(results.reduce((n, r) => n + r.blob.size, 0))}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setPicked(
                picked.size === results.length
                  ? new Set()
                  : new Set(results.map((r) => r.id)),
              )
            }
          >
            {picked.size === results.length ? "Clear selection" : "Select all"}
          </Button>
          {picked.size > 0 && (
            <Button
              size="sm"
              className="ml-auto"
              onClick={() =>
                onDownloadMany(results.filter((r) => picked.has(r.id)))
              }
            >
              <Download size={14} aria-hidden="true" /> Download {picked.size}{" "}
              selected
            </Button>
          )}
        </div>
      )}
      <ul className="space-y-1">
        {visible.map((r) => (
          <li
            key={r.id}
            className={cn(
              "flex items-center gap-3 rounded-md border bg-surface px-3 py-2",
              picked.has(r.id) ? "border-brand-border" : "border-line",
            )}
          >
            {!single && (
              <input
                type="checkbox"
                checked={picked.has(r.id)}
                onChange={() => togglePick(r.id)}
                aria-label={`Select ${r.name}`}
                className="size-5 shrink-0 accent-[var(--color-brand)]"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                <FileName
                  name={r.name.slice(r.name.lastIndexOf("/") + 1)}
                  dim={
                    r.name.includes("/")
                      ? r.name.slice(0, r.name.lastIndexOf("/") + 1)
                      : undefined
                  }
                />
              </p>
              <p className="tabular text-meta text-fg-3">
                {FORMATS[r.format]?.label ?? r.format.toUpperCase()} ·{" "}
                {single ? `${formatBytes(inputSize)} → ` : ""}
                {formatBytes(r.blob.size)}
                {single && (
                  <>
                    {" · "}
                    <SizeDelta before={inputSize} after={r.blob.size} />
                  </>
                )}
                {single && isImage(r.format) && <ImageDims url={r.url} />}
              </p>
            </div>
            {nextTools(r.format).length > 0 && (
              <FormatPicker
                variant="continue"
                options={nextTools(r.format)}
                value={null}
                onChange={(slug) => continueWith(r, slug)}
                fileName={r.name}
              />
            )}
            {single && <CopyResult r={r} />}
            <Button
              variant="secondary"
              data-testid="download-result"
              onClick={() => onDownload(r)}
              className="max-sm:w-10 max-sm:px-0"
            >
              <Download size={16} aria-hidden="true" />
              <span className="hidden sm:inline">
                {r.downloaded ? "Download again" : "Download"}
              </span>
              <span className="sr-only sm:hidden">Download {r.name}</span>
            </Button>
          </li>
        ))}
      </ul>
      {results.length > 6 && (
        <button
          type="button"
          onClick={() => setShowAll((s) => !s)}
          className="mt-1 h-10 w-full rounded-md text-meta font-semibold text-fg-2 hover:bg-surface"
        >
          {showAll ? "Show fewer" : `Show all ${results.length} files`}
        </button>
      )}
    </div>
  );
}

function CombineCard({
  job,
  onDownload,
  onDownloadMany,
  onCancel,
}: {
  job: CombineJob;
  onDownload: (r: ResultFile) => void;
  onDownloadMany: (list: ResultFile[]) => void;
  onCancel: () => void;
}) {
  const t = getTool(job.toolSlug)!;
  return (
    <div className="border-t border-line px-4 py-4 sm:px-5" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center">
          <FileIcon
            format={
              t.output === "same" || t.output === "any" ? t.inputs[0] : t.output
            }
            size={34}
          />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold">{t.title}</p>
          <p className="tabular text-meta text-fg-3">
            {job.status === "converting"
              ? job.progress != null
                ? `Working… ${Math.round(job.progress * 100)}%`
                : "Working…"
              : job.status === "completed"
                ? "Finished"
                : job.status === "cancelled"
                  ? "Cancelled"
                  : "Failed"}
          </p>
        </div>
        {job.status === "converting" && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
      {job.status === "failed" && job.error && (
        <p
          className="mt-2 flex items-start gap-2 text-meta text-danger"
          role="alert"
        >
          <CircleAlert
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          {job.error}
        </p>
      )}
      {job.status === "completed" && (
        <ResultList
          fromSlug={job.toolSlug}
          results={job.results}
          inputSize={job.inputBytes}
          note={job.note}
          warning={job.warning}
          onDownload={onDownload}
          onDownloadMany={onDownloadMany}
        />
      )}
    </div>
  );
}

const subscribeNothing = () => () => {};

/** Paste shortcut for this platform, or null until known (and on touch screens, where it is hidden). */
function usePasteKey() {
  return useSyncExternalStore(
    subscribeNothing,
    () =>
      /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
        ? "⌘ V"
        : "Ctrl + V",
    () => null,
  );
}

/** Formats the site can read, grouped by category, from the tools that are live. */
function supportedFormats() {
  const seen = new Set<string>();
  AVAILABLE_TOOLS.forEach((t) => t.inputs.forEach((f) => f !== "any" && FORMATS[f] && seen.add(f)));
  const groups = new Map<string, string[]>();
  Object.values(FORMATS).forEach((f) => {
    if (!seen.has(f.id)) return;
    const label = CATEGORIES.find((c) => c.id === f.category)?.label ?? f.category;
    groups.set(label, [...(groups.get(label) ?? []), f.label]);
  });
  return [...groups.entries()];
}

function FormatsDisclosure({ tool }: { tool?: Tool }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const groups = useMemo(() => (open ? supportedFormats() : []), [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  if (tool)
    return (
      <span>
        {tool.inputs.includes("any") ? "Any file" : tool.inputs.map((f) => FORMATS[f]?.label).join(", ")}, up to {tool.maxSizeMB} MB
      </span>
    );
  return (
    <span ref={ref} data-no-pick className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="supported-formats"
        onClick={() => setOpen((o) => !o)}
        className="rounded-sm font-semibold text-fg-2 underline decoration-line-strong underline-offset-[3px] hover:text-fg hover:decoration-fg-3"
      >
        Supported formats
      </button>
      {open && (
        <span
          id="supported-formats"
          className="absolute left-1/2 top-full z-40 mt-2 w-[min(320px,calc(100vw-48px))] -translate-x-1/2 cursor-auto rounded-lg border border-line bg-surface p-4 text-left shadow-pop animate-pop-in md:left-0 md:translate-x-0"
        >
          {groups.map(([label, list]) => (
            <span key={label} className="mb-2.5 block">
              <span className="block text-meta font-semibold text-fg">{label}</span>
              <span className="block text-meta text-fg-2">{list.join(", ")}</span>
            </span>
          ))}
          <Link href="/tools" className="mt-3 inline-block text-meta font-semibold text-fg underline underline-offset-[3px]">
            See all tools
          </Link>
        </span>
      )}
    </span>
  );
}

/** The empty uploader: a defined target inside a quiet surface. Click anywhere to choose files. */
function DropTarget({
  tool,
  dragging,
  onPick,
  onSample,
}: {
  tool?: Tool;
  dragging: false | "valid" | "invalid";
  onPick: () => void;
  /** Loads the bundled sample file(s) for this tool, when it has any. */
  onSample?: () => void;
}) {
  const pasteKey = usePasteKey();
  return (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("button, a, [data-no-pick]")) return;
        onPick();
      }}
      className={cn(
        "flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-5 rounded-[10px] border-[1.5px] border-dashed px-5 py-6 text-center transition-[border-color,background-color,box-shadow] duration-150 md:min-h-[176px] md:flex-row md:gap-6 md:px-8 md:text-left",
        dragging === "valid"
          ? "border-brand bg-brand-subtle shadow-[0_0_0_4px_rgb(230_0_35/0.08)]"
          : dragging === "invalid"
            ? "border-warn/60 bg-warn-soft/50"
            : "border-line-strong bg-sunken/40 hover:border-fg/35 hover:bg-sunken/70",
      )}
    >
      <span
        key={dragging || "idle"}
        className={cn(
          "grid size-14 shrink-0 place-items-center rounded-xl transition-colors duration-150",
          dragging === "valid"
            ? "bg-brand text-white motion-safe:animate-[nudge_700ms_cubic-bezier(.3,0,.3,1)_2]"
            : dragging === "invalid"
              ? "bg-surface text-warn"
              : "border border-line bg-surface text-brand shadow-[0_1px_2px_rgb(17_17_17/0.05)]",
        )}
        aria-hidden="true"
      >
        {dragging === "invalid" ? <Ban size={24} /> : <ArrowUp size={24} strokeWidth={2.25} />}
      </span>
      <div className="min-w-0 md:flex-1">
        <h2 className="text-title text-fg" aria-live="polite">
          {dragging === "valid"
            ? "Release to add your files"
            : dragging === "invalid"
              ? "These files can't be used here"
              : "Drop your files here"}
        </h2>
        <p className="mt-1 text-sm text-fg-2">
          {dragging === "invalid" && tool ? (
            <>
              {tool.title} takes {tool.inputs.map((f) => FORMATS[f]?.label).join(", ")} files.
            </>
          ) : tool ? (
            <>
              <FormatsDisclosure tool={tool} />
              <span className="mt-1 flex items-center justify-center gap-1.5 text-meta text-fg-3 md:justify-start">
                <Lock size={14} aria-hidden="true" /> Files stay on your device
              </span>
            </>
          ) : (
            <>
              Images, PDFs, audio and more. <FormatsDisclosure />
            </>
          )}
        </p>
      </div>
      <div className={cn("flex flex-col items-center gap-2.5", dragging && "invisible")}>
        <Button variant="primary" className="h-[52px] min-w-48 rounded-btn px-7 text-base" onClick={onPick} tabIndex={dragging ? -1 : undefined}>
          <Upload size={20} aria-hidden="true" /> Choose files
        </Button>
        <p className="text-meta text-fg-3 [@media(pointer:coarse)]:hidden">
          Or paste files from your clipboard
          {pasteKey && (
            <>
              {" "}
              <kbd className="rounded border border-line bg-surface px-1 py-px font-sans text-xs font-semibold text-fg-2">{pasteKey}</kbd>
            </>
          )}
        </p>
        {onSample && (
          <button type="button" onClick={onSample} tabIndex={dragging ? -1 : undefined} className="rounded-sm text-meta font-semibold text-fg-2 underline decoration-line-strong underline-offset-4 hover:text-fg hover:decoration-fg">
            Try with a sample file
          </button>
        )}
      </div>
    </div>
  );
}
