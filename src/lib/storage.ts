/** Repository pattern: localStorage is the instant source of truth, Firestore mirrors it when configured. */
import { collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, setDoc } from "firebase/firestore";
import { cloud, type CloudSession } from "./firebase";
import type { DocumentRecord, SavedVocabItem, UserPreferences } from "@/types/schema";

export interface StorageAdapter {
  listVocab(): Promise<SavedVocabItem[]>;
  saveVocab(item: SavedVocabItem): Promise<void>;
  removeVocab(id: string): Promise<void>;
  getPreferences(): Promise<UserPreferences | null>;
  savePreferences(p: UserPreferences): Promise<void>;
  listDocuments(): Promise<DocumentRecord[]>;
  saveDocument(d: DocumentRecord): Promise<void>;
  removeDocument(id: string): Promise<void>;
}

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

const K = { vocab: "literary_vocab_v1", prefs: "literary_prefs_v1", docs: "literary_docs_v1", gone: "literary_deleted_v1" };

const local: StorageAdapter = {
  async listVocab() {
    return read<SavedVocabItem[]>(K.vocab, []);
  },
  async saveVocab(item) {
    write(K.vocab, [item, ...read<SavedVocabItem[]>(K.vocab, []).filter((v) => v.id !== item.id)]);
  },
  async removeVocab(id) {
    write(K.vocab, read<SavedVocabItem[]>(K.vocab, []).filter((v) => v.id !== id));
  },
  async getPreferences() {
    return read<UserPreferences | null>(K.prefs, null);
  },
  async savePreferences(p) {
    write(K.prefs, p);
  },
  async listDocuments() {
    return read<DocumentRecord[]>(K.docs, []);
  },
  async saveDocument(d) {
    write(K.docs, [d, ...read<DocumentRecord[]>(K.docs, []).filter((x) => x.id !== d.id)]);
  },
  async removeDocument(id) {
    write(K.docs, read<DocumentRecord[]>(K.docs, []).filter((x) => x.id !== id));
  },
};

/** Runs a Firestore write in the background; the local write has already succeeded. */
function mirror(op: (s: CloudSession) => Promise<unknown>): void {
  void cloud()
    .then((s) => (s ? op(s) : null))
    .catch((err) => console.warn("Cloud sync failed", err));
}

const ref = (s: CloudSession, group: string, id: string) => doc(s.db, "users", s.userId, group, id);

export const storage: StorageAdapter = {
  async listVocab() {
    const mine = await local.listVocab();
    const s = await cloud();
    if (!s) return mine;
    try {
      const snap = await getDocs(query(collection(s.db, "users", s.userId, "vocab"), orderBy("createdAt", "desc")));
      const gone = new Set(read<string[]>(K.gone, []));
      const merged = new Map(mine.map((v) => [v.id, v]));
      const remoteIds = new Set(snap.docs.map((d) => d.id));
      for (const v of mine) if (!remoteIds.has(v.id)) mirror((c) => setDoc(ref(c, "vocab", v.id), v));
      snap.forEach((d) => {
        const v = d.data() as SavedVocabItem;
        if (!gone.has(v.id)) merged.set(v.id, v);
      });
      const all = [...merged.values()].sort((a, b) => b.createdAt - a.createdAt);
      write(K.vocab, all);
      return all;
    } catch {
      return mine;
    }
  },
  async saveVocab(item) {
    await local.saveVocab(item);
    write(K.gone, read<string[]>(K.gone, []).filter((id) => id !== item.id));
    mirror((s) => setDoc(ref(s, "vocab", item.id), item));
  },
  async removeVocab(id) {
    await local.removeVocab(id);
    write(K.gone, [...read<string[]>(K.gone, []), id].slice(-500));
    mirror((s) => deleteDoc(ref(s, "vocab", id)));
  },
  async getPreferences() {
    const mine = await local.getPreferences();
    const s = await cloud();
    if (!s) return mine;
    try {
      const remote = (await getDoc(ref(s, "meta", "preferences"))).data() as UserPreferences | undefined;
      return remote && remote.updatedAt > (mine?.updatedAt ?? 0) ? remote : mine;
    } catch {
      return mine;
    }
  },
  async savePreferences(p) {
    await local.savePreferences(p);
    mirror((s) => setDoc(ref(s, "meta", "preferences"), p));
  },
  listDocuments: () => local.listDocuments(),
  async saveDocument(d) {
    await local.saveDocument(d);
    // Firestore rejects undefined values
    mirror((s) => setDoc(ref(s, "documents", d.id), JSON.parse(JSON.stringify(d)) as DocumentRecord));
  },
  async removeDocument(id) {
    await local.removeDocument(id);
    mirror((s) => deleteDoc(ref(s, "documents", id)));
  },
};
