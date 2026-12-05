"use client";

import { useId } from "react";
import { isVisible, type SettingDef, type Settings } from "@/lib/registry";

const control =
  "h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-body text-fg transition-colors duration-[120ms] hover:border-fg/30 focus-visible:border-brand";

export function SettingsFields({ defs, values, onChange }: { defs: SettingDef[]; values: Settings; onChange: (key: string, value: Settings[string]) => void }) {
  const all = defs.filter((d) => isVisible(d, values));
  if (!all.length) return <p className="text-sm text-fg-3">This tool has no options. It uses the best defaults.</p>;
  const basic = all.filter((d) => !d.advanced);
  const more = all.filter((d) => d.advanced);
  if (!more.length) return <Fields defs={basic} values={values} onChange={onChange} />;
  // Advanced options open on their own when one of them is already in use.
  const changed = defs.some((d) => d.advanced && values[d.key] !== undefined && values[d.key] !== d.default);
  return (
    <div className="space-y-4">
      {basic.length > 0 && <Fields defs={basic} values={values} onChange={onChange} />}
      <details open={changed || undefined} className="group rounded-md border border-line">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-semibold text-fg [&::-webkit-details-marker]:hidden">
          More options
          <span className="hidden truncate text-meta font-normal text-fg-3 group-open:hidden sm:inline">{more.map((d) => d.label).join(", ")}</span>
        </summary>
        <div className="border-t border-line p-3">
          <Fields defs={more} values={values} onChange={onChange} />
        </div>
      </details>
    </div>
  );
}

function Fields({ defs: visible, values, onChange }: { defs: SettingDef[]; values: Settings; onChange: (key: string, value: Settings[string]) => void }) {
  const base = useId();

  return (
    <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
      {visible.map((d) => {
        const id = `${base}-${d.key}`;
        const hintId = d.hint ? `${id}-hint` : undefined;
        const v = values[d.key] ?? d.default;
        const label = (
          <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-fg">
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
          <p id={hintId} className="mt-1.5 text-meta text-fg-3">
            {d.hint}
          </p>
        );

        switch (d.type) {
          case "toggle":
            return (
              <div key={d.key} className="sm:col-span-2">
                <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                  <input id={id} type="checkbox" checked={Boolean(v)} onChange={(e) => onChange(d.key, e.target.checked)} className="size-5 accent-[var(--color-brand)]" aria-describedby={hintId} />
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
                  className="h-11 w-full accent-[var(--color-brand)]"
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
                  {d.unit && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-meta text-fg-3">{d.unit}</span>}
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
                  <input id={id} type="color" value={String(v)} onChange={(e) => onChange(d.key, e.target.value)} className="h-11 w-14 cursor-pointer rounded-md border border-line bg-surface p-1" aria-describedby={hintId} />
                  <span className="tabular text-sm text-fg-2">{String(v)}</span>
                </div>
                {hint}
              </div>
            );
        }
      })}
    </div>
  );
}
