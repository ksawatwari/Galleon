"use client";

import { useMemo } from "react";
import { OcrOverlayReader } from "./OcrOverlayReader";
import { TextLayerReader } from "./TextLayerReader";
import { WordTooltip } from "./WordTooltip";
import { errorMessage, useHoverTranslate } from "@/hooks/useHoverTranslate";
import { usePageGloss } from "@/hooks/usePageGloss";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { toVocabItem, useVocabStore, vocabId } from "@/hooks/useVocabStore";
import type { DocumentPage, DocumentRecord } from "@/types/schema";

interface Props {
  record: DocumentRecord;
  page: DocumentPage;
  nextSentences?: string[];
}

export function ReaderPage({ record, page, nextSentences }: Props) {
  const { prefs } = useUserPreferences();
  const { items, save } = useVocabStore();
  const tokens = useMemo(() => (page.mode === "text" ? page.tokens : page.ocrTokens) ?? [], [page]);
  const context = {
    tokens,
    sentences: page.sentences,
    eraPreset: record.eraPreset,
    customEraNote: record.eraPreset === "custom" ? record.customEraNote : undefined,
    bookTitle: record.title,
  };
  const gloss = usePageGloss({ ...context, enabled: true, prefetch: nextSentences });
  const hover = useHoverTranslate({
    ...context,
    delayMs: prefs.hoverDelayMs,
    lookup: gloss.lookup,
    pending: gloss.status === "loading",
    version: gloss.version,
  });
  const a = hover.active;
  const saved = Boolean(a?.result && items.some((v) => v.id === vocabId(a.result!.targetCluster, a.sentence)));

  return (
    <>
      <div aria-live="polite" className="mb-3 flex min-h-6 items-center justify-center gap-2 text-xs text-caption">
        {gloss.status === "loading" && (
          <>
            <span className="size-2 animate-pulse rounded-full bg-crimson" />
            Translating this page. You can start hovering.
          </>
        )}
        {gloss.status === "ready" && "Page ready. Hover any word."}
        {gloss.status === "error" && gloss.errorCode && (
          <>
            {errorMessage(gloss.errorCode)}
            <button type="button" onClick={gloss.retry} className="text-crimson underline">
              Retry
            </button>
          </>
        )}
      </div>
      {page.mode === "text" ? (
        <article className="rounded-2xl border border-line bg-card px-5 py-8 shadow-card sm:px-14 sm:py-14">
          <TextLayerReader
            tokens={tokens}
            active={a}
            fontSizePx={prefs.readerFontSizePx}
            lineHeight={prefs.readerLineHeight}
            open={hover.open}
            leave={hover.leave}
          />
        </article>
      ) : page.ocrTokens?.length ? (
        <OcrOverlayReader imageDataUrl={page.imageDataUrl ?? ""} tokens={page.ocrTokens} active={a} open={hover.open} leave={hover.leave} />
      ) : (
        <p className="text-center text-muted">No English text found on this page</p>
      )}
      <WordTooltip
        active={a}
        saved={saved}
        onSave={() => a?.result && void save(toVocabItem(a.result, a.sentence, record.title, record.eraPreset))}
        onDeep={hover.deepen}
        onClose={hover.close}
        onEnter={hover.keepOpen}
        onLeave={hover.leave}
      />
    </>
  );
}
