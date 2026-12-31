"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { translateOnDevice } from "@/lib/browserTranslator";
import { findCluster } from "@/lib/tokenizer";
import { cacheKey, readWordCache, writeWordCache } from "@/lib/translationCache";
import { authHeaders } from "@/lib/firebase";
import { bumpUsage } from "@/lib/usage";
import type { GlossHit } from "./usePageGloss";
import type { ApiErrorCode } from "@/types/engine";
import type { EraTonePreset, TranslationResult, WordToken } from "@/types/schema";

export interface ActiveHover {
  index: number;
  cluster: number[];
  anchor: HTMLElement;
  sentence: string;
  status: "loading" | "done" | "error";
  result?: TranslationResult;
  message?: string;
  deepLoading?: boolean;
}

interface Options {
  tokens: WordToken[];
  sentences: string[];
  eraPreset: EraTonePreset;
  customEraNote?: string;
  bookTitle: string;
  delayMs: number;
  /** pre-translated words (page glossary or demo data) */
  lookup?: (index: number) => GlossHit | undefined;
  /** true while the page glossary is still streaming */
  pending?: boolean;
  version?: number;
  offlineOnly?: boolean;
}

const MESSAGES: Record<ApiErrorCode, string> = {
  quota: "โควต้า AI ฟรีเต็มชั่วคราว คำที่แปลไว้แล้วยังใช้ได้ตามปกติ",
  no_key: "ยังไม่ได้ใส่ GEMINI_API_KEY ใน Vercel (ใส่แล้วต้อง Redeploy)",
  signin: "กด “เข้าสู่ระบบ” ด้านบนก่อนใช้การแปล",
  forbidden: "บัญชีนี้ไม่ได้รับอนุญาต ตรวจ ALLOWED_EMAILS ใน Vercel",
  setup: "ยังตั้งค่าไม่ครบ: ใส่ ALLOWED_EMAILS และค่า Firebase ใน Vercel แล้ว Redeploy",
  rate_limited: "ชี้เร็วเกินไป รอสักครู่แล้วลองใหม่",
  bad_request: "ส่งข้อความนี้ไปแปลไม่ได้",
  upstream: "แปลไม่สำเร็จ ลองชี้อีกครั้ง",
};

export const errorMessage = (code: ApiErrorCode) => MESSAGES[code];

export function useHoverTranslate(o: Options) {
  const [active, setActive] = useState<ActiveHover | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const opts = useRef(o);
  opts.current = o;
  const openTimer = useRef(0);
  const closeTimer = useRef(0);
  const request = useRef<AbortController | null>(null);
  /** true while the open tooltip is waiting for the page stream */
  const waiting = useRef(false);

  const cancel = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    request.current?.abort();
  }, []);

  const close = useCallback(() => {
    cancel();
    setActive(null);
  }, [cancel]);

  const keepOpen = useCallback(() => window.clearTimeout(closeTimer.current), []);

  const leave = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(close, 200);
  }, [close]);

  const ask = useCallback(async (base: ActiveHover, deep: boolean) => {
    const { tokens, sentences, eraPreset, customEraNote, bookTitle, offlineOnly } = opts.current;
    const token = tokens[base.index];
    const key = cacheKey(token.cleanWord, `${deep ? "deep:" : ""}${base.sentence}#${base.index}`, eraPreset, customEraNote);
    const show = (result: TranslationResult) => {
      const cluster = findCluster(tokens, token.sentenceIndex, result.targetCluster, base.index);
      setActive({ ...base, status: "done", result, cluster: cluster.length ? cluster : [base.index], deepLoading: false });
    };
    const fail = async (code: ApiErrorCode) => {
      const local = code === "quota" || code === "no_key" ? await translateOnDevice(token.cleanWord) : null;
      if (request.current !== controller) return;
      if (local) show(local);
      else if (deep && base.result) setActive({ ...base, deepLoading: false, message: MESSAGES[code] });
      else setActive({ ...base, status: "error", message: MESSAGES[code] });
    };
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const cached = readWordCache(key);
    if (cached) return show(cached);
    if (offlineOnly) {
      const local = await translateOnDevice(token.cleanWord);
      if (request.current !== controller) return;
      if (local) return show(local);
      return setActive({ ...base, status: "error", message: "เดโมนี้แปลไว้ล่วงหน้าเฉพาะคำที่มีเส้นประ เปิดบทตัวอย่างเพื่อชี้ได้ทุกคำ" });
    }
    try {
      bumpUsage();
      const neighbours = sentences.slice(Math.max(0, token.sentenceIndex - 2), token.sentenceIndex + 2).join(" ");
      const res = await fetch("/api/translate", {
        method: "POST",
        signal: controller.signal,
        headers: await authHeaders(),
        body: JSON.stringify({
          hoveredWord: token.cleanWord,
          sentence: base.sentence.slice(0, 2000),
          surroundingParagraph: neighbours.slice(0, 4000),
          eraPreset,
          customEraNote,
          bookTitle,
          deep,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { code?: ApiErrorCode };
        return await fail(body.code ?? "upstream");
      }
      const result = (await res.json()) as TranslationResult;
      writeWordCache(key, result);
      if (request.current === controller) show(result);
    } catch {
      if (!controller.signal.aborted) await fail("upstream");
    }
  }, []);

  const open = useCallback(
    (index: number, anchor: HTMLElement, immediate: boolean) => {
      const { tokens, sentences, lookup, pending, delayMs } = opts.current;
      const token = tokens[index];
      if (!token?.isWord) return;
      keepOpen();
      window.clearTimeout(openTimer.current);
      const current = activeRef.current;
      if (current?.cluster.includes(index) && current.status !== "error") return;
      const hit = lookup?.(index);
      const sentence = sentences[token.sentenceIndex] ?? token.text;
      const start = () => {
        request.current?.abort();
        const fresh = opts.current.lookup?.(index);
        const base: ActiveHover = { index, anchor, sentence, cluster: [index], status: "loading" };
        waiting.current = !fresh && Boolean(opts.current.pending);
        if (fresh) setActive({ ...base, status: "done", result: fresh.result, cluster: fresh.cluster });
        else if (opts.current.pending) setActive(base); // resolved by the stream below
        else {
          setActive(base);
          void ask(base, false);
        }
      };
      // translated words answer almost instantly; network lookups wait for the hover delay
      if (immediate) start();
      else openTimer.current = window.setTimeout(start, hit ? 60 : pending ? 120 : delayMs);
    },
    [ask, keepOpen],
  );

  useEffect(() => {
    const current = activeRef.current;
    if (!waiting.current || !current || current.status !== "loading") return;
    const hit = opts.current.lookup?.(current.index);
    if (!hit && o.pending) return;
    waiting.current = false;
    if (hit) setActive({ ...current, status: "done", result: hit.result, cluster: hit.cluster });
    else void ask(current, false); // the page translation skipped this word
  }, [o.version, o.pending, ask]);

  const deepen = useCallback(() => {
    const current = activeRef.current;
    if (!current?.result) return;
    const next = { ...current, deepLoading: true, message: undefined };
    setActive(next);
    void ask(next, true);
  }, [ask]);

  useEffect(() => close(), [o.tokens, o.eraPreset, close]);
  useEffect(() => cancel, [cancel]);

  return { active, open, leave, close, keepOpen, deepen };
}
