"use client";

import { ReaderPage } from "@/components/ReaderPage";
import { ReaderToolbar } from "@/components/ReaderToolbar";
import { UploadZone } from "@/components/UploadZone";
import { useBook } from "@/hooks/useBook";
import { useUserPreferences } from "@/hooks/useUserPreferences";

export default function Reader() {
  const { prefs, update, ready } = useUserPreferences();
  const book = useBook();
  const { record, page, progress, error } = book;

  const bar = progress && (
    <div role="status" className="mx-auto max-w-sm py-16 text-center">
      <p className="text-sm text-muted">{progress.label}…</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-cream">
        <div className="h-full rounded-full bg-crimson transition-[width]" style={{ width: `${Math.max(4, progress.ratio * 100)}%` }} />
      </div>
    </div>
  );

  if (!record) {
    return (
      bar || (
        <UploadZone
          shelf={book.shelf}
          error={error}
          onFile={(f) => ready && void book.load(f, f.name, prefs.defaultEraPreset)}
          onSample={book.openSample}
          onOpen={(d) => void book.openSaved(d)}
          onRemove={(d) => void book.remove(d)}
        />
      )
    );
  }

  return (
    <>
      <ReaderToolbar
        title={record.title}
        page={page?.pageNumber ?? record.lastReadPage}
        totalPages={record.totalPages}
        onPage={(n) => void book.show(n)}
        onClose={book.close}
        era={record.eraPreset}
        customNote={record.customEraNote ?? ""}
        onEra={(era, note) => {
          book.setEra(era, note);
          update({ defaultEraPreset: era, customEraDescription: note });
        }}
      />
      <main className="mx-auto max-w-3xl px-3 py-5 sm:px-6">
        {bar}
        {error && (
          <p role="alert" className="rounded-xl bg-tint p-4 text-center text-sm text-crimson-deep">
            {error}{" "}
            <button type="button" className="underline" onClick={() => void book.show(record.lastReadPage)}>
              ลองใหม่
            </button>
          </p>
        )}
        {page && <ReaderPage key={page.pageNumber} record={record} page={page} nextSentences={book.nextSentences} />}
      </main>
    </>
  );
}
