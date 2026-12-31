import { z } from "zod";
import type { GlossEntry } from "@/types/engine";
import type { TranslationResult } from "@/types/schema";

const text = z.string().max(600);
const optional = text.nullish();

const lineSchema = z.object({
  s: z.coerce.number().int().min(0),
  w: z.string().min(1).max(200),
  th: text.min(1),
  g: text.default(""),
  b: text.default(""),
  i: z.union([z.number(), z.boolean()]).nullish(),
  lt: optional,
  pn: optional,
  en: optional,
  me: optional,
});

export const resultSchema: z.ZodType<TranslationResult> = z.object({
  targetCluster: z.string().min(1),
  isIdiomOrPhrase: z.boolean(),
  cannotTranslateAlone: z.boolean(),
  grammarRole: z.string(),
  contextualTranslation: z.string().min(1),
  literalTrap: z.string().nullable(),
  pronounNuance: z.string().nullable(),
  eraNote: z.string().nullable(),
  modernEquivalent: z.string().nullable(),
  contextBreakdown: z.string(),
});

/** Parses one JSONL line from the model. Returns null for anything malformed. */
export function parseGlossLine(line: string): GlossEntry | null {
  const trimmed = line.trim().replace(/,$/, "");
  if (!trimmed.startsWith("{")) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(trimmed);
  } catch {
    return null;
  }
  const parsed = lineSchema.safeParse(raw);
  if (!parsed.success) return null;
  const d = parsed.data;
  const isPhrase = Boolean(d.i);
  return {
    s: d.s,
    w: d.w,
    result: {
      targetCluster: d.w,
      isIdiomOrPhrase: isPhrase,
      cannotTranslateAlone: isPhrase,
      grammarRole: d.g,
      contextualTranslation: d.th,
      literalTrap: d.lt || null,
      pronounNuance: d.pn || null,
      eraNote: d.en || null,
      modernEquivalent: d.me || null,
      contextBreakdown: d.b,
    },
  };
}
