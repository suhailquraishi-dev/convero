/**
 * Hands result files to another tool page without uploading or storing them.
 * Lives in memory for this tab only: client-side navigation keeps the module,
 * a reload clears it, and each handoff can be taken once.
 */
const store = new Map<string, File[]>();

export function handoff(files: File[]) {
  const id = Math.random().toString(36).slice(2, 10);
  store.set(id, files);
  return id;
}

export function takeHandoff(id: string) {
  const files = store.get(id);
  store.delete(id);
  return files;
}
