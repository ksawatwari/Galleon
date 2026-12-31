"use client";

import { useState } from "react";
import { BookOpen, FileUp, Trash2 } from "lucide-react";
import type { DocumentRecord } from "@/types/schema";

interface Props {
  shelf: DocumentRecord[];
  error: string | null;
  onFile: (file: File) => void;
  onSample: () => void;
  onOpen: (doc: DocumentRecord) => void;
  onRemove: (doc: DocumentRecord) => void;
}

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp";

export function UploadZone({ shelf, error, onFile, onSample, onOpen, onRemove }: Props) {
  const [over, setOver] = useState(false);
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-center font-display text-3xl font-semibold">What are you reading today?</h1>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const file = e.dataTransfer.files[0];
          if (file) onFile(file);
        }}
        className={`mt-6 flex cursor-pointer flex-col items-center rounded-3xl border-2 border-dashed px-6 py-14 text-center transition-colors focus-within:border-crimson ${
          over ? "border-crimson bg-tint" : "border-crimson/35 bg-card hover:bg-cream"
        }`}
      >
        <FileUp size={32} strokeWidth={1.5} className="text-crimson" aria-hidden />
        <span className="mt-3 font-semibold">Drop a file here, or click to choose</span>
        <span className="mt-1 text-sm text-caption">PDF, PNG, JPG, WEBP · Your file stays on this device; only text is sent for translation</span>
        <input
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-tint p-3 text-sm text-crimson-deep">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={onSample}
        className="mx-auto mt-5 flex items-center gap-2 rounded-full border border-crimson bg-card px-5 py-2.5 text-sm font-medium text-crimson hover:bg-tint"
      >
        <BookOpen size={16} strokeWidth={1.6} />
        Open a sample text
      </button>
      {shelf.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold text-muted">Recent files</h2>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card">
            {shelf.map((d) => (
              <li key={d.id} className="flex items-center gap-2 p-3">
                <button type="button" onClick={() => onOpen(d)} className="min-w-0 flex-1 text-left hover:text-crimson">
                  <span className="block truncate font-medium">{d.title}</span>
                  <span className="text-xs text-caption">
                    Continue on page {d.lastReadPage} of {d.totalPages}
                  </span>
                </button>
                <button type="button" onClick={() => onRemove(d)} aria-label={`Delete ${d.title}`} className="p-2 text-caption hover:text-crimson">
                  <Trash2 size={16} strokeWidth={1.6} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
