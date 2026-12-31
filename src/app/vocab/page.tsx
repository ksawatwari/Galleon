"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Search } from "lucide-react";
import { VocabCard } from "@/components/VocabCard";
import { useVocabStore } from "@/hooks/useVocabStore";
import { ERA_LABELS } from "@/lib/eras";
import type { SavedVocabItem } from "@/types/schema";

/** Tab-separated file that Anki imports directly (front, back, example). */
function exportAnki(items: SavedVocabItem[]) {
  const clean = (s: string) => s.replace(/[\t\r\n]+/g, " ");
  const body = items.map((v) => [v.targetCluster, v.contextualTranslation, v.sourceSentence].map(clean).join("\t")).join("\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/tab-separated-values;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "vocab-anki.tsv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function Vocab() {
  const { items, loading, remove } = useVocabStore();
  const [q, setQ] = useState("");
  const [phrasesOnly, setPhrasesOnly] = useState(false);
  const [book, setBook] = useState("");
  const [era, setEra] = useState("");

  const needle = q.trim().toLowerCase();
  const shown = items.filter(
    (v) =>
      (!phrasesOnly || v.isIdiomOrPhrase) &&
      (!book || v.bookTitle === book) &&
      (!era || v.eraPreset === era) &&
      (!needle || `${v.targetCluster} ${v.contextualTranslation} ${v.sourceSentence}`.toLowerCase().includes(needle)),
  );
  const chip = (on: boolean) =>
    `rounded-full border px-4 py-2 text-sm ${on ? "border-crimson bg-tint text-crimson-deep" : "border-line bg-card text-muted"}`;
  const select = "max-w-full rounded-full border border-line bg-card px-3 py-2 text-sm text-muted";

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold">My vocabulary</h1>
      <p className="mt-1 text-sm text-caption">Saved items: {items.length}</p>
      <label className="mt-6 flex items-center gap-2 rounded-full border border-line bg-card px-4 py-3 focus-within:border-crimson">
        <Search size={17} strokeWidth={1.6} className="text-caption" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search words, translations or sentences" className="w-full bg-transparent outline-none" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={chip(!phrasesOnly)} onClick={() => setPhrasesOnly(false)}>
          All
        </button>
        <button type="button" className={chip(phrasesOnly)} onClick={() => setPhrasesOnly(true)}>
          Idioms and phrases
        </button>
        <select aria-label="Filter by source" value={book} onChange={(e) => setBook(e.target.value)} className={select}>
          <option value="">All sources</option>
          {[...new Set(items.map((v) => v.bookTitle))].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Filter by style" value={era} onChange={(e) => setEra(e.target.value)} className={select}>
          <option value="">All styles</option>
          {Object.entries(ERA_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        {shown.length > 0 && (
          <button type="button" onClick={() => exportAnki(shown)} className={`${chip(false)} flex items-center gap-1.5`}>
            <Download size={15} strokeWidth={1.6} /> Export to Anki
          </button>
        )}
      </div>
      {loading ? (
        <p className="mt-12 text-center text-caption">Loading…</p>
      ) : shown.length === 0 ? (
        <div className="mt-12 text-center text-muted">
          <p>{items.length ? "Nothing matches these filters" : "No saved words yet"}</p>
          {!items.length && (
            <Link href="/reader" className="mt-3 inline-block text-crimson underline">
              Go to the reader
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {shown.map((v) => (
            <VocabCard key={v.id} item={v} onDelete={() => void remove(v.id)} />
          ))}
        </div>
      )}
    </main>
  );
}
