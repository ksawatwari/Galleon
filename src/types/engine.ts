/** Types of the quota-saving engine, kept apart so schema.ts stays verbatim. */
import type { TranslationResult } from "./schema";

export interface PageSentence {
  i: number;
  text: string;
}

/** One hoverable word/phrase produced by the whole-page translation. */
export interface GlossEntry {
  /** sentence index */
  s: number;
  /** exact substring of that sentence */
  w: string;
  result: TranslationResult;
}

export type PageStreamEvent =
  | { type: "entry"; entry: GlossEntry }
  | { type: "done"; model: string; complete: boolean }
  | { type: "error"; code: ApiErrorCode; retryAfterSec?: number };

export type ApiErrorCode = "quota" | "no_key" | "bad_request" | "upstream" | "rate_limited" | "signin" | "forbidden" | "setup";
