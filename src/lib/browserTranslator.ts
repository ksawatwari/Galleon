/** Chrome's on-device Translator API: free and unlimited, used when cloud quota runs out. */
import type { TranslationResult } from "@/types/schema";

interface LocalTranslator {
  translate(text: string): Promise<string>;
}
interface TranslatorFactory {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<LocalTranslator>;
}

let instance: Promise<LocalTranslator | null> | null = null;

function get(): Promise<LocalTranslator | null> {
  const factory = (globalThis as { Translator?: TranslatorFactory }).Translator;
  if (!factory) return Promise.resolve(null);
  const pair = { sourceLanguage: "en", targetLanguage: "th" };
  instance ??= factory
    .availability(pair)
    .then((a) => (a === "unavailable" ? null : factory.create(pair)))
    .catch(() => null)
    .then((t) => {
      if (!t) instance = null; // model download may need a click first: retry later
      return t;
    });
  return instance;
}

export async function translateOnDevice(word: string): Promise<TranslationResult | null> {
  const translator = await get();
  if (!translator) return null;
  try {
    return {
      targetCluster: word,
      isIdiomOrPhrase: false,
      cannotTranslateAlone: false,
      grammarRole: "Basic on-device translation",
      contextualTranslation: await translator.translate(word),
      literalTrap: null,
      pronounNuance: null,
      eraNote: null,
      modernEquivalent: null,
      contextBreakdown: "Single-word translation without context, because online AI is unavailable right now.",
    };
  } catch {
    return null;
  }
}
