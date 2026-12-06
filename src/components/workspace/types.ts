import type { Settings } from "@/lib/registry";

export type JobStatus =
  | "validating"
  | "ready"
  | "unsupported"
  | "queued"
  | "converting"
  | "completed"
  | "failed"
  | "cancelled";

export interface ResultFile {
  id: string;
  blob: Blob;
  name: string;
  format: string;
  url: string;
  downloaded: boolean;
}

export interface Item {
  id: string;
  file: File;
  format: string | null;
  mismatch: boolean;
  /** Tool chosen for this file (universal mode) or the page tool. */
  toolSlug: string | null;
  settings: Settings;
  status: JobStatus;
  progress: number | null;
  error?: string;
  note?: string;
  /** The result does not meet what was asked, e.g. a size target was missed. */
  warning?: boolean;
  results: ResultFile[];
  previewUrl?: string;
  /** A low-memory device and a large file: shown before converting, does not block. */
  memoryHint?: string;
  /** Over the size limit of the chosen tool's engine. */
  tooLarge?: boolean;
  /** Page count, for PDFs once read. */
  pages?: number;
}

export interface CombineJob {
  toolSlug: string;
  status: "converting" | "completed" | "failed" | "cancelled";
  progress: number | null;
  error?: string;
  note?: string;
  warning?: boolean;
  results: ResultFile[];
  inputBytes: number;
}
