import type { Settings, Tool } from "../registry";
import { baseName, UserError } from "../utils";
import type { RunResult } from "./types";

function positionOf(text: string, message: string) {
  const m = message.match(/position (\d+)/i);
  if (!m) return "";
  const pos = Number(m[1]);
  const before = text.slice(0, pos);
  const line = before.split("\n").length;
  const col = pos - before.lastIndexOf("\n");
  return ` (line ${line}, column ${col})`;
}

export function parseJson(text: string) {
  try {
    return JSON.parse(text.replace(/^﻿/, ""));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    throw new UserError(`This is not valid JSON${positionOf(text, msg)}. ${msg.replace(/^JSON\.parse: /, "")}`.trim());
  }
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as object)
        .sort((a, b) => a.localeCompare(b))
        .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

export function detectDelimiter(sample: string) {
  const firstLine = sample.split(/\r?\n/)[0] ?? "";
  const counts = [",", ";", "\t", "|"].map((d) => [d, firstLine.split(d).length - 1] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ",";
}

/** RFC 4180 style CSV parser: quoted fields, escaped quotes, newlines in quotes. */
export function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
      continue;
    }
    if (ch === '"' && field === "") inQuotes = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (inQuotes) throw new UserError("The CSV has a quote that is never closed.");
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

function coerce(value: string): unknown {
  if (value === "") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null") return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(value) && value.length < 16) return Number(value);
  return value;
}

function csvEscape(value: unknown, delimiter: string) {
  let s = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (s.includes('"') || s.includes(delimiter) || /[\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function runData(tool: Tool, files: File[], s: Settings): Promise<RunResult> {
  const file = files[0];
  const text = await file.text();
  const name = baseName(file.name);

  if (tool.op === "json-format") {
    let data = parseJson(text);
    if (s.sortKeys) data = sortKeys(data);
    const indent = s.indent === "min" ? undefined : s.indent === "tab" ? "\t" : Number(s.indent) || 2;
    const out = JSON.stringify(data, null, indent) + (indent ? "\n" : "");
    return { outputs: [{ blob: new Blob([out], { type: "application/json" }), name: `${name}${s.indent === "min" ? ".min" : ".formatted"}.json`, format: "json" }] };
  }

  if (tool.op === "csv-json") {
    const delimiter = s.delimiter === "auto" ? detectDelimiter(text) : s.delimiter === "tab" ? "\t" : String(s.delimiter);
    const rows = parseCsv(text, delimiter);
    if (!rows.length) throw new UserError("The CSV file is empty.");
    const conv = (v: string) => (s.numbers ? coerce(v) : v);
    let data: unknown[];
    if (s.header) {
      const seen = new Map<string, number>();
      const headers = rows[0].map((h, i) => {
        const key = h.trim() || `column_${i + 1}`;
        const n = seen.get(key) ?? 0;
        seen.set(key, n + 1);
        return n ? `${key}_${n + 1}` : key;
      });
      data = rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, conv(r[i] ?? "")])));
    } else {
      data = rows.map((r) => r.map(conv));
    }
    const out = JSON.stringify(data, null, 2) + "\n";
    return {
      outputs: [{ blob: new Blob([out], { type: "application/json" }), name: `${name}.json`, format: "json" }],
      note: `${data.length} row${data.length === 1 ? "" : "s"} converted.`,
    };
  }

  if (tool.op === "json-csv") {
    const data = parseJson(text);
    const rows: unknown[] = Array.isArray(data) ? data : [data];
    const delimiter = s.delimiter === "tab" ? "\t" : String(s.delimiter || ",");
    let lines: string[];
    if (rows.every((r) => Array.isArray(r))) {
      lines = (rows as unknown[][]).map((r) => r.map((v) => csvEscape(v, delimiter)).join(delimiter));
    } else {
      const keys: string[] = [];
      for (const r of rows) {
        if (r && typeof r === "object" && !Array.isArray(r)) {
          for (const k of Object.keys(r)) if (!keys.includes(k)) keys.push(k);
        }
      }
      if (!keys.length) throw new UserError("Expected an array of objects, like [{\"name\": \"Ada\"}].");
      lines = [keys.map((k) => csvEscape(k, delimiter)).join(delimiter)];
      for (const r of rows) {
        const obj = (r && typeof r === "object" ? r : { value: r }) as Record<string, unknown>;
        lines.push(keys.map((k) => csvEscape(obj[k], delimiter)).join(delimiter));
      }
    }
    return {
      outputs: [{ blob: new Blob([lines.join("\r\n") + "\r\n"], { type: "text/csv" }), name: `${name}.csv`, format: "csv" }],
      note: `${rows.length} row${rows.length === 1 ? "" : "s"} written.`,
    };
  }

  throw new UserError("This data operation is not available.");
}
