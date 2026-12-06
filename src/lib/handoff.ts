/**
 * Hands files to another tool page ("Continue with", switching formats) without uploading them.
 *
 * The converter runs in an iframe that is replaced when the page changes, so files cannot stay in
 * memory across the switch. They wait in this browser's IndexedDB on the converter's own origin,
 * which pages with ads cannot read, and are deleted as soon as the next tool takes them. Anything
 * not taken within two minutes (a closed tab, a failed navigation) is deleted on the next visit.
 * Safari in private browsing (and WebKit in tests) refuses File and Blob values in IndexedDB, so
 * the files are then stored as bytes with their name and type, and rebuilt on arrival.
 * If IndexedDB is unavailable the files stay in memory, which still works within one page.
 */
const DB = "convero-handoff";
const STORE = "files";
const TTL_MS = 2 * 60 * 1000;
const memory = new Map<string, File[]>();

/** A file as plain bytes, for browsers that cannot store File objects. */
interface Bytes {
  name: string;
  type: string;
  lastModified: number;
  data: ArrayBuffer;
}

interface Entry {
  id: string;
  at: number;
  files: (File | Bytes)[];
}

async function asBytes(f: File): Promise<Bytes> {
  return { name: f.name, type: f.type, lastModified: f.lastModified, data: await f.arrayBuffer() };
}

function asFile(f: File | Bytes): File {
  return f instanceof File ? f : new File([f.data], f.name, { type: f.type, lastModified: f.lastModified });
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no IndexedDB"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = run(t.objectStore(STORE));
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

/** Deletes handoffs older than two minutes. */
async function sweep(db: IDBDatabase) {
  const all = (await tx<Entry[]>(db, "readonly", (s) => s.getAll() as IDBRequest<Entry[]>)) ?? [];
  const old = all.filter((e) => Date.now() - e.at > TTL_MS).map((e) => e.id);
  if (old.length) await tx(db, "readwrite", (s) => void old.forEach((id) => s.delete(id)));
}

function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function handoff(files: File[]): Promise<string> {
  const id = newId();
  try {
    const db = await open();
    await sweep(db);
    try {
      await tx(db, "readwrite", (s) => s.put({ id, at: Date.now(), files } satisfies Entry));
    } catch {
      const bytes = await Promise.all(files.map(asBytes));
      await tx(db, "readwrite", (s) => s.put({ id, at: Date.now(), files: bytes } satisfies Entry));
    }
    db.close();
  } catch {
    memory.set(id, files);
  }
  return id;
}

export async function takeHandoff(id: string): Promise<File[] | undefined> {
  if (!/^[0-9a-f]{16}$/.test(id)) return undefined;
  const inMemory = memory.get(id);
  if (inMemory) {
    memory.delete(id);
    return inMemory;
  }
  try {
    const db = await open();
    const entry = await tx<Entry>(db, "readonly", (s) => s.get(id) as IDBRequest<Entry>);
    await tx(db, "readwrite", (s) => void s.delete(id));
    await sweep(db);
    db.close();
    return entry && Date.now() - entry.at <= TTL_MS ? entry.files.map(asFile) : undefined;
  } catch {
    return undefined;
  }
}

/** Clears leftovers from earlier visits. Safe to call on every converter load. */
export async function sweepHandoffs() {
  try {
    const db = await open();
    await sweep(db);
    db.close();
  } catch {
    // Nothing to clean.
  }
}
