import type { EraTonePreset, TranslationResult } from "@/types/schema";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { cloud } from "./firebase";
import type { GlossEntry } from "@/types/engine";

const KEY = "literary_hover_cache_v1";
const CAP = 500;
export const PROMPT_VERSION = "p1";

/** 53-bit string hash (cyrb53): deterministic and collision-safe enough for a cache key. */
export function hash(input: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export const cacheKey = (word: string, sentence: string, era: EraTonePreset, note = ""): string =>
  hash([PROMPT_VERSION, word.toLowerCase(), sentence, era, note].join("\u0001"));

type Entry = { result: TranslationResult; cachedAt: number };
let memory: Map<string, Entry> | null = null;

function load(): Map<string, Entry> {
  if (memory) return memory;
  memory = new Map();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) memory = new Map(Object.entries(JSON.parse(raw) as Record<string, Entry>).sort((x, y) => x[1].cachedAt - y[1].cachedAt));
  } catch {
    /* corrupted or blocked storage: start empty */
  }
  return memory;
}

function persist(map: Map<string, Entry>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(map)));
  } catch {
    /* storage full: the in-memory copy still works */
  }
}

export function readWordCache(key: string): TranslationResult | null {
  const map = load();
  const hit = map.get(key);
  if (!hit) return null;
  map.delete(key);
  map.set(key, { result: hit.result, cachedAt: Date.now() });
  return hit.result;
}

export function writeWordCache(key: string, result: TranslationResult): void {
  const map = load();
  map.delete(key);
  map.set(key, { result, cachedAt: Date.now() });
  while (map.size > CAP) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
  persist(map);
}

/* Whole-page glossaries are large, so they live in IndexedDB (never evicted by the 500 cap). */
export async function readPageCache(key: string): Promise<GlossEntry[] | undefined> {
  const local = await idbGet<GlossEntry[]>("pages", key);
  if (local) return local;
  const s = await cloud();
  if (!s) return undefined;
  try {
    const entries = (await getDoc(doc(s.db, "users", s.userId, "gloss", key))).data()?.entries as GlossEntry[] | undefined;
    if (entries) await idbPut("pages", key, entries);
    return entries;
  } catch {
    return undefined;
  }
}

export async function writePageCache(key: string, entries: GlossEntry[]): Promise<void> {
  await idbPut("pages", key, entries);
  // not awaited: the reader never waits for the cloud copy
  void cloud()
    .then((s) => s && setDoc(doc(s.db, "users", s.userId, "gloss", key), { entries }))
    .catch((err) => console.warn("Cloud sync failed", err));
}

type StoreName = "pages" | "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("literary_hover", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("pages");
      req.result.createObjectStore("files");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(store: StoreName, mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  try {
    const db = await open();
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = op(tx.objectStore(store));
      tx.oncomplete = () => {
        db.close();
        resolve(req.result as T);
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return undefined; // private mode etc.: caching is optional
  }
}

export const idbGet = <T>(store: StoreName, key: string) => run<T>(store, "readonly", (s) => s.get(key));
export const idbPut = async (store: StoreName, key: string, value: unknown): Promise<void> => {
  await run(store, "readwrite", (s) => s.put(value, key));
};
export const idbDelete = async (store: StoreName, key: string): Promise<void> => {
  await run(store, "readwrite", (s) => s.delete(key));
};
