import type { Settings, Tool } from "../registry";

export interface Output {
  blob: Blob;
  name: string;
  /** Format id of the output, used for labels and previews. */
  format: string;
}

export interface RunResult {
  outputs: Output[];
  /** Honest note about the result, e.g. "Target size not reached". */
  note?: string;
  /** True when the result does not meet what was asked (for example a size target was missed). */
  warning?: boolean;
}

export interface RunContext {
  signal: AbortSignal;
  /** Report real progress between 0 and 1, or null for indeterminate. */
  onProgress: (fraction: number | null) => void;
  /** Detected input formats, aligned with the files array. */
  formats: (string | null)[];
}

export type EngineRunner = (tool: Tool, files: File[], settings: Settings, ctx: RunContext) => Promise<RunResult>;
