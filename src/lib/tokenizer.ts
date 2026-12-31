import type { WordToken } from "@/types/schema";

export const cleanWord = (s: string): string =>
  s.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

const ABBREVIATION = /(?:^|\s)(?:Mr|Mrs|Ms|Dr|St|Prof|Rev|Fr|Sr|Jr|Mt|Capt|Col|Gen|Lt|vs|etc|No|[A-Z])\.$/;

export function splitSentences(paragraph: string): string[] {
  const seg = new Intl.Segmenter("en", { granularity: "sentence" });
  const out: string[] = [];
  let carry = "";
  for (const { segment } of seg.segment(paragraph)) {
    carry += segment;
    if (ABBREVIATION.test(carry.trimEnd())) continue;
    if (carry.trim()) out.push(carry.trim());
    carry = "";
  }
  if (carry.trim()) out.push(carry.trim());
  return out;
}

export interface TokenizedText {
  sentences: string[];
  tokens: WordToken[];
}

/** Splits paragraphs into word tokens. A token with text "\n" marks a paragraph break. */
export function tokenize(paragraphs: string[]): TokenizedText {
  const sentences: string[] = [];
  const tokens: WordToken[] = [];
  const push = (text: string, sentenceIndex: number) => {
    const clean = cleanWord(text);
    tokens.push({ index: tokens.length, text, cleanWord: clean, sentenceIndex, isWord: clean.length > 0 });
  };
  paragraphs.forEach((paragraph, p) => {
    if (p > 0) push("\n", Math.max(0, sentences.length - 1));
    for (const sentence of splitSentences(paragraph.replace(/\s+/g, " ").trim())) {
      const si = sentences.push(sentence) - 1;
      // em-dashes glue two words together in books ("landowner”—for")
      for (const part of sentence.split(/(\s+|—|--)/)) {
        if (part) push(part, si);
      }
    }
  });
  return { sentences, tokens };
}

const words = (phrase: string): string[] => phrase.split(/\s+|—|--/).map(cleanWord).filter(Boolean);

/**
 * Finds the token indices covered by `phrase` inside one sentence.
 * Prefers the occurrence that contains `mustInclude`; otherwise the first free one.
 */
export function findCluster(
  tokens: WordToken[],
  sentenceIndex: number,
  phrase: string,
  mustInclude?: number,
  taken?: ReadonlySet<number>,
): number[] {
  const want = words(phrase);
  if (want.length === 0) return [];
  const pool = tokens.filter((t) => t.sentenceIndex === sentenceIndex && t.isWord);
  for (let i = 0; i + want.length <= pool.length; i++) {
    const slice = pool.slice(i, i + want.length);
    if (!slice.every((t, k) => t.cleanWord === want[k])) continue;
    const ids = slice.map((t) => t.index);
    if (mustInclude !== undefined && !ids.includes(mustInclude)) continue;
    if (taken && ids.some((id) => taken.has(id))) continue;
    return ids;
  }
  return [];
}
