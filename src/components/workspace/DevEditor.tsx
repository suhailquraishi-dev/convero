"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Copy, Download, FileUp, LoaderCircle } from "lucide-react";
import { describeError, runTool } from "@/lib/engines";
import { FORMATS } from "@/lib/formats";
import type { Settings, Tool } from "@/lib/registry";
import { downloadBlob, formatBytes } from "@/lib/utils";
import { Button } from "../ui/button";
import { useToast } from "../ui/toast";
import { highlight } from "./Previews";
import { SettingsFields } from "./SettingsFields";

const SAMPLES: Record<string, string> = {
  json: '{"name":"Convero","tools":48,"private":true,"formats":["png","pdf","mp3"]}',
  csv: "name,size,converted\nphoto.png,2048,true\nreport.pdf,51200,false",
};

type Out = { text: string; blob: Blob; name: string; note?: string } | { error: string } | null;

/**
 * Two panel editor for text tools: type or paste on the left, the result
 * updates on the right as you type. Runs the same engine as file conversion.
 */
export function DevEditor({ tool, values, onChange }: { tool: Tool; values: Settings; onChange: (key: string, value: Settings[string]) => void }) {
  const ext = tool.inputs[0];
  const outExt = tool.output === "same" ? ext : tool.output;
  const [input, setInput] = useState("");
  const [result, setOut] = useState<Out>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const id = useId();

  useEffect(() => {
    if (!input.trim()) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const file = new File([input], `input.${ext}`, { type: FORMATS[ext]?.mime ?? "text/plain" });
        const res = await runTool(tool, [file], values, { signal: ctrl.signal, onProgress: () => {}, formats: [ext] });
        const o = res.outputs[0];
        if (!ctrl.signal.aborted) setOut({ text: await o.blob.text(), blob: o.blob, name: o.name.replace(/^input/, "converted"), note: res.note });
      } catch (e) {
        if (!ctrl.signal.aborted) setOut({ error: describeError(e) });
      } finally {
        if (!ctrl.signal.aborted) setBusy(false);
      }
    }, 250);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [input, values, tool, ext]);

  // Clearing the input hides the last result without another render pass.
  const out = input.trim() ? result : null;
  const lines = input ? input.split("\n").length : 0;
  const ok = out && "text" in out;

  return (
    <div>
      <div className="grid gap-px overflow-hidden border-b border-line bg-line lg:grid-cols-2">
        <div className="flex min-w-0 flex-col bg-surface">
          <div className="flex h-12 items-center gap-2 border-b border-line px-4">
            <label htmlFor={`${id}-in`} className="text-sm font-semibold">
              Input <span className="font-normal text-fg-3">{FORMATS[ext]?.label}</span>
            </label>
            <span className="tabular text-meta text-fg-3">{lines ? `${lines} lines` : ""}</span>
            <div className="ml-auto flex gap-1">
              {!input && (
                <Button variant="ghost" size="sm" onClick={() => setInput(SAMPLES[ext] ?? "")}>
                  Try a sample
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
                <FileUp size={14} aria-hidden="true" /> Open file
              </Button>
              {input && (
                <Button variant="ghost" size="sm" onClick={() => setInput("")}>
                  Clear
                </Button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept={FORMATS[ext]?.extensions.map((e) => `.${e}`).join(",")}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (f.size > 5 * 1024 * 1024) {
                  toast("Files over 5 MB work better in the Files tab.", "info");
                  return;
                }
                setInput(await f.text());
              }}
            />
          </div>
          <textarea
            id={`${id}-in`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={`Paste or type ${FORMATS[ext]?.label ?? ext.toUpperCase()} here`}
            className="h-80 w-full resize-y p-4 font-mono text-[13px] leading-5 text-fg outline-none placeholder:text-fg-3 lg:h-96"
          />
        </div>

        <div className="flex min-w-0 flex-col bg-surface">
          <div className="flex h-12 items-center gap-2 border-b border-line px-4">
            <p className="text-sm font-semibold">
              Output <span className="font-normal text-fg-3">{FORMATS[outExt]?.label}</span>
            </p>
            <span className="tabular text-meta" aria-live="polite">
              {busy && input.trim() ? (
                <LoaderCircle size={14} className="animate-spin text-fg-3" aria-label="Updating" />
              ) : ok ? (
                <span className="inline-flex items-center gap-1 text-success">
                  <CircleCheck size={14} aria-hidden="true" /> Valid · {formatBytes(out.blob.size)}
                </span>
              ) : out ? (
                <span className="inline-flex items-center gap-1 text-danger">
                  <CircleAlert size={14} aria-hidden="true" /> Error
                </span>
              ) : null}
            </span>
            {ok && (
              <div className="ml-auto flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(out.text);
                      toast("Copied to clipboard");
                    } catch {
                      toast("Copy is blocked in this browser. Download the file instead.", "error");
                    }
                  }}
                >
                  <Copy size={14} aria-hidden="true" /> Copy
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    downloadBlob(out.blob, out.name);
                    toast(`Downloaded ${out.name}`);
                  }}
                >
                  <Download size={14} aria-hidden="true" /> Download
                </Button>
              </div>
            )}
          </div>
          {out && "error" in out ? (
            <p role="alert" className="flex items-start gap-2 p-4 text-sm text-danger">
              <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {out.error}
            </p>
          ) : ok ? (
            <>
              {out.note && <p className="border-b border-line px-4 py-2 text-meta text-fg-2">{out.note}</p>}
              <pre className="tabular h-80 overflow-auto p-4 font-mono text-[13px] leading-5 text-fg lg:h-96" tabIndex={0} aria-label="Output">
                <code>{outExt === "json" ? highlight(out.text.slice(0, 200_000)) : out.text.slice(0, 200_000)}</code>
              </pre>
            </>
          ) : (
            <p className="grid h-80 place-items-center p-4 text-sm text-fg-3 lg:h-96">The result appears here as you type.</p>
          )}
        </div>
      </div>
      {tool.settings.length > 0 && (
        <div className="px-4 py-5 sm:px-5">
          <h2 className="mb-4 text-body font-semibold">Options</h2>
          <SettingsFields defs={tool.settings} values={values} onChange={onChange} />
        </div>
      )}
    </div>
  );
}
