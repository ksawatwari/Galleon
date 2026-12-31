"use client";

/**
 * The quota saver: one streamed request translates a whole page chunk, so every later hover is free.
 * Results are kept in IndexedDB, so re-reading a page never costs a request.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { hash, PROMPT_VERSION, readPageCache, writePageCache } from "@/lib/translationCache";
import { findCluster } from "@/lib/tokenizer";
import { authHeaders } from "@/lib/firebase";
import { bumpUsage } from "@/lib/usage";
import type { ApiErrorCode, GlossEntry, PageSentence, PageStreamEvent } from "@/types/engine";
import type { EraTonePreset, TranslationResult, WordToken } from "@/types/schema";

const CHUNK_CHARS = 3500;

export function chunkSentences(sentences: string[]): PageSentence[][] {
  const chunks: PageSentence[][] = [];
  let size = 0;
  sentences.forEach((raw, i) => {
    const text = raw.slice(0, 3000);
    const last = chunks[chunks.length - 1];
    if (!last || size + text.length > CHUNK_CHARS || last.length >= 100) {
      chunks.push([{ i, text }]);
      size = text.length;
    } else {
      last.push({ i, text });
      size += text.length;
    }
  });
  return chunks;
}

export interface GlossHit {
  result: TranslationResult;
  cluster: number[];
}

export type GlossStatus = "idle" | "loading" | "ready" | "error";

interface Options {
  tokens: WordToken[];
  sentences: string[];
  eraPreset: EraTonePreset;
  customEraNote?: string;
  bookTitle: string;
  enabled: boolean;
  /** next page's sentences, translated ahead of time once the current page is done */
  prefetch?: string[];
}

const keyOf = (chunk: PageSentence[], era: EraTonePreset, note = "") =>
  hash([PROMPT_VERSION, era, note, ...chunk.map((s) => s.text)].join("\u0001"));

const inFlight = new Map<string, Promise<unknown>>();

type Outcome = { ok: true } | { ok: false; code: ApiErrorCode };

async function fetchChunk(
  chunk: PageSentence[],
  o: Pick<Options, "eraPreset" | "customEraNote" | "bookTitle">,
  signal: AbortSignal,
  onEntry: (e: GlossEntry) => void,
): Promise<Outcome> {
  const key = keyOf(chunk, o.eraPreset, o.customEraNote);
  // cached entries use chunk-relative sentence numbers, so they survive re-pagination
  const base = chunk[0].i;
  // the same chunk may still be prefetching: wait for it instead of paying twice
  await inFlight.get(key);
  if (signal.aborted) return { ok: true };
  const cached = await readPageCache(key);
  if (cached) {
    cached.forEach((e) => onEntry({ ...e, s: e.s + base }));
    return { ok: true };
  }
  let release = () => {};
  inFlight.set(key, new Promise<void>((resolve) => (release = resolve)));
  const collected: GlossEntry[] = [];
  try {
    bumpUsage();
    const res = await fetch("/api/translate/page", {
      method: "POST",
      signal,
      headers: await authHeaders(),
      body: JSON.stringify({
        sentences: chunk.map((s) => ({ i: s.i - base, text: s.text })),
        eraPreset: o.eraPreset,
        customEraNote: o.customEraNote,
        bookTitle: o.bookTitle,
      }),
    });
    if (!res.ok || !res.body) {
      const body = (await res.json().catch(() => ({}))) as { code?: ApiErrorCode };
      return { ok: false, code: body.code ?? "upstream" };
    }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let complete = false;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line) as PageStreamEvent;
        if (event.type === "entry") {
          collected.push(event.entry);
          onEntry({ ...event.entry, s: event.entry.s + base });
        } else if (event.type === "done") complete = event.complete;
        else return { ok: false, code: event.code };
      }
    }
    if (!complete || collected.length === 0) return { ok: false, code: "upstream" };
    await writePageCache(key, collected);
    return { ok: true };
  } catch {
    return { ok: false, code: "upstream" };
  } finally {
    inFlight.delete(key);
    release();
  }
}

export function usePageGloss(options: Options) {
  const { tokens, sentences, eraPreset, customEraNote, bookTitle, enabled, prefetch } = options;
  const hits = useRef(new Map<number, GlossHit>());
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState<GlossStatus>("idle");
  const [errorCode, setErrorCode] = useState<ApiErrorCode | null>(null);
  const [attempt, setAttempt] = useState(0);
  const prefetchKey = prefetch ? hash(prefetch.join("\u0001")) : "";
  const prefetchRef = useRef(prefetch);
  prefetchRef.current = prefetch;

  useEffect(() => {
    hits.current = new Map();
    setVersion((v) => v + 1);
    setErrorCode(null);
    if (!enabled || sentences.length === 0) {
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    const taken = new Set<number>();
    let frame = 0;
    const add = (e: GlossEntry) => {
      const cluster = findCluster(tokens, e.s, e.w, undefined, taken);
      if (cluster.length === 0) return;
      for (const id of cluster) {
        taken.add(id);
        hits.current.set(id, { result: e.result, cluster });
      }
      // batch re-renders to one per frame while the stream pours in
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        setVersion((v) => v + 1);
      });
    };
    setStatus("loading");
    // small delay: flipping quickly through pages must not spend quota
    const timer = window.setTimeout(async () => {
      for (const chunk of chunkSentences(sentences)) {
        const out = await fetchChunk(chunk, { eraPreset, customEraNote, bookTitle }, controller.signal, add);
        if (controller.signal.aborted) return;
        if (!out.ok) {
          setErrorCode(out.code);
          setStatus("error");
          return;
        }
      }
      setStatus("ready");
    }, 450);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [tokens, sentences, eraPreset, customEraNote, bookTitle, enabled, attempt]);

  useEffect(() => {
    const next = prefetchRef.current;
    if (status !== "ready" || !next?.length) return;
    // only after the reader has stayed a while; never cancelled mid-flight, so no wasted requests
    const timer = window.setTimeout(async () => {
      for (const chunk of chunkSentences(next)) {
        const out = await fetchChunk(chunk, { eraPreset, customEraNote, bookTitle }, new AbortController().signal, () => {});
        if (!out.ok) return;
      }
    }, 12_000);
    return () => window.clearTimeout(timer);
  }, [status, prefetchKey, eraPreset, customEraNote, bookTitle]);

  const lookup = useCallback((index: number) => hits.current.get(index), []);
  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { lookup, status, errorCode, version, retry };
}
