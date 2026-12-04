"use client";

import { useId } from "react";
import { isVisible, type SettingDef, type Settings } from "@/lib/registry";

const control =
  "h-11 w-full rounded-control border border-line bg-surface px-3 text-[15px] text-fg transition-colors hover:border-line-strong focus-visible:border-accent";

export function SettingsFields({ defs, values, onChange }: { defs: SettingDef[]; values: Settings; onChange: (key: string, value: Settings[string]) => void }) {
  const base = useId();
  const visible = defs.filter((d) => isVisible(d, values));
  if (!visible.length) return <p className="text-[14px] text-fg-3">This tool has no options. It uses the best defaults.</p>;

  return (
    <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
      {visible.map((d) => {
        const id = `${base}-${d.key}`;
        const hintId = d.hint ? `${id}-hint` : undefined;
        const v = values[d.key] ?? d.default;
        const label = (
          <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-[14px] font-medium text-fg">
            <span>{d.label}</span>
            {d.type === "range" && (
              <span className="tabular text-fg-2">
                {String(v)}
                {d.unit ?? ""}
              </span>
            )}
          </label>
        );
        const hint = d.hint && (
          <p id={hintId} className="mt-1.5 text-[13px] leading-[18px] text-fg-3">
            {d.hint}
          </p>
        );

        switch (d.type) {
          case "toggle":
            return (
              <div key={d.key} className="sm:col-span-2">
                <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-[14px] font-medium">
                  <input id={id} type="checkbox" checked={Boolean(v)} onChange={(e) => onChange(d.key, e.target.checked)} className="size-5 accent-[var(--color-accent)]" aria-describedby={hintId} />
                  {d.label}
                </label>
                {hint}
              </div>
            );
          case "select":
            return (
              <div key={d.key}>
                {label}
                <select id={id} value={String(v)} onChange={(e) => onChange(d.key, e.target.value)} className={control} aria-describedby={hintId}>
                  {d.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {hint}
              </div>
            );
          case "range":
            return (
              <div key={d.key}>
                {label}
                <input
                  id={id}
                  type="range"
                  min={d.min}
                  max={d.max}
                  step={d.step}
                  value={Number(v)}
                  onChange={(e) => onChange(d.key, Number(e.target.value))}
                  className="h-11 w-full accent-[var(--color-accent)]"
                  aria-describedby={hintId}
                  aria-valuetext={`${v}${d.unit ?? ""}`}
                />
                {hint}
              </div>
            );
          case "number":
            return (
              <div key={d.key}>
                {label}
                <div className="relative">
                  <input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min={d.min}
                    max={d.max}
                    value={Number(v) === 0 && d.optional ? "" : String(v)}
                    placeholder={d.optional ? "0" : undefined}
                    onChange={(e) => {
                      const n = e.target.value === "" ? 0 : Number(e.target.value);
                      if (!Number.isNaN(n)) onChange(d.key, d.max ? Math.min(d.max, Math.max(d.min ?? 0, n)) : Math.max(d.min ?? 0, n));
                    }}
                    className={`${control} tabular ${d.unit ? "pr-12" : ""}`}
                    aria-describedby={hintId}
                  />
                  {d.unit && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-fg-3">{d.unit}</span>}
                </div>
                {hint}
              </div>
            );
          case "text":
            return (
              <div key={d.key}>
                {label}
                <input id={id} type="text" value={String(v)} placeholder={d.placeholder} onChange={(e) => onChange(d.key, e.target.value)} className={control} aria-describedby={hintId} />
                {hint}
              </div>
            );
          case "color":
            return (
              <div key={d.key}>
                {label}
                <div className="flex items-center gap-3">
                  <input id={id} type="color" value={String(v)} onChange={(e) => onChange(d.key, e.target.value)} className="h-11 w-14 cursor-pointer rounded-control border border-line bg-surface p-1" aria-describedby={hintId} />
                  <span className="tabular text-[14px] text-fg-2">{String(v)}</span>
                </div>
                {hint}
              </div>
            );
        }
      })}
    </div>
  );
}
