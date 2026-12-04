"use client";

import { useEffect, useState } from "react";
import { Check, ClipboardPaste, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { useToast } from "../ui/toast";

const checker = "bg-[conic-gradient(#eee_25%,#fff_0_50%,#eee_0_75%,#fff_0)] bg-[length:12px_12px]";

/** Drag or use arrow keys to compare the original and the result in place. */
export function CompareSlider({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50);
  return (
    <figure className="relative mb-2 overflow-hidden rounded-md border border-line bg-surface">
      <div className={cn("relative h-48 sm:h-64", checker)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={after} alt="Result" className="absolute inset-0 size-full object-contain" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={before} alt="Original" className={cn("absolute inset-0 size-full object-contain", checker)} />
        </div>
        <span className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-brand" style={{ left: `${pos}%` }} aria-hidden="true">
          <span className="absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-brand bg-white text-meta font-bold text-brand">⇆</span>
        </span>
        <span className="pointer-events-none absolute left-2 top-2 rounded-sm bg-ink/80 px-1.5 py-0.5 text-meta font-semibold text-white">Before</span>
        <span className="pointer-events-none absolute right-2 top-2 rounded-sm bg-ink/80 px-1.5 py-0.5 text-meta font-semibold text-white">After</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Compare before and after"
          className="absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
      </div>
    </figure>
  );
}

/** Light JSON highlighting: strings, numbers, literals and keys. */
function highlight(text: string) {
  const out: React.ReactNode[] = [];
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b|\b(true|false|null)\b/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      out.push(
        <span key={k++} className={m[2] ? "text-[#1d4ed8]" : "text-[#0b7d56]"}>
          {m[1]}
        </span>,
      );
      if (m[2]) out.push(m[2]);
    } else if (m[3]) out.push(<span key={k++} className="text-[#b45309]">{m[3]}</span>);
    else out.push(<span key={k++} className="text-[#7c3aed]">{m[4]}</span>);
    last = re.lastIndex;
  }
  out.push(text.slice(last));
  return out;
}

const PREVIEW_LIMIT = 200_000;

/** Read-only code panel for text results, with copy. */
export function TextPreview({ blob, format }: { blob: Blob; format: string }) {
  const [text, setText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  useEffect(() => {
    let live = true;
    blob.text().then((t) => live && setText(t));
    return () => {
      live = false;
    };
  }, [blob]);
  if (text == null) return null;
  const shown = text.length > PREVIEW_LIMIT ? text.slice(0, PREVIEW_LIMIT) : text;
  const lines = shown.split("\n").length;
  return (
    <div className="mb-2 overflow-hidden rounded-md border border-line bg-surface">
      <div className="flex items-center gap-2 border-b border-line px-3 py-1.5">
        <span className="tabular text-meta text-fg-3">
          {format.toUpperCase()} · {text.split("\n").length.toLocaleString()} lines
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              toast("Copied to clipboard");
              setTimeout(() => setCopied(false), 1600);
            } catch {
              toast("Copy is blocked in this browser. Download the file instead.", "error");
            }
          }}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />} {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="tabular max-h-72 overflow-auto p-3 font-mono text-[13px] leading-5 text-fg" tabIndex={0} aria-label={`${format.toUpperCase()} output, ${lines} lines`}>
        <code>{format === "json" ? highlight(shown) : shown}</code>
      </pre>
      {text.length > PREVIEW_LIMIT && <p className="border-t border-line px-3 py-1.5 text-meta text-fg-3">Preview shows the first 200,000 characters. The download has everything.</p>}
    </div>
  );
}

/** Paste text instead of choosing a file, for developer tools. */
export function PasteInput({ ext, onFile }: { ext: string; onFile: (file: File) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  if (!open)
    return (
      <Button variant="ghost" className="mt-2" onClick={() => setOpen(true)}>
        <ClipboardPaste size={16} aria-hidden="true" /> Paste {ext.toUpperCase()} instead
      </Button>
    );
  return (
    <div className="mt-4 w-full max-w-xl text-left" onClick={(e) => e.stopPropagation()}>
      <label htmlFor="paste-input" className="mb-1.5 block text-sm font-semibold">
        Paste {ext.toUpperCase()}
      </label>
      <textarea
        id="paste-input"
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        spellCheck={false}
        rows={8}
        className="w-full rounded-md border border-line-strong bg-surface p-3 font-mono text-[13px] leading-5 text-fg hover:border-fg/30 focus-visible:border-brand"
        placeholder={ext === "json" ? '{"name": "Convero"}' : "name,size\nphoto.png,2048"}
      />
      <div className="mt-2 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!value.trim()}
          onClick={() => {
            onFile(new File([value], `pasted.${ext}`, { type: ext === "json" ? "application/json" : "text/csv" }));
            setValue("");
            setOpen(false);
          }}
        >
          Use this {ext.toUpperCase()}
        </Button>
      </div>
    </div>
  );
}
