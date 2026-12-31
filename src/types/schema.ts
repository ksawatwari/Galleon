export type EnglishFontKey = 'inter' | 'jakarta' | 'lora' | 'newsreader';

export type EraTonePreset =
  | 'general'                      // any kind of writing (default)
  | '19th_century_russian_classic' // วรรณกรรมคลาสสิกรัสเซีย ศตวรรษที่ 19 (เช่น Dostoevsky)
  | 'victorian_classic'            // วรรณกรรมวิกตอเรียน / อังกฤษยุคเก่า
  | 'modern_fiction'               // นิยายสมัยใหม่
  | 'philosophy_academic'          // ปรัชญา / บทความวิชาการ
  | 'casual_contemporary'          // ภาษาพูดร่วมสมัย
  | 'custom';                      // กำหนดบริบทเอง

export interface UserPreferences {
  defaultEnFont: EnglishFontKey;
  readerFontSizePx: number;        // default: 19
  readerLineHeight: number;        // default: 1.85
  defaultEraPreset: EraTonePreset;
  customEraDescription?: string;
  hoverDelayMs: number;            // default: 220
  updatedAt: number;
}

export type SourceFileType = 'pdf-text' | 'pdf-scan' | 'image';

export interface WordToken {
  index: number;                   // Global token index within the page
  text: string;                    // Raw display text including punctuation
  cleanWord: string;               // Lowercased alphabetic token for matching
  sentenceIndex: number;           // Maps to sentences[sentenceIndex]
  isWord: boolean;                 // False for pure whitespace/punctuation
}

export interface NormalizedBBox {
  xPct: number;                    // 0..100 percentage of image width
  yPct: number;                    // 0..100 percentage of image height
  wPct: number;
  hPct: number;
}

export interface OcrWordToken extends WordToken {
  bbox: NormalizedBBox;
  confidence: number;
}

export interface DocumentPage {
  pageNumber: number;
  mode: 'text' | 'ocr-image';
  sentences: string[];             // Full sentences for rich LLM context window
  tokens?: WordToken[];            // Used in text mode
  imageDataUrl?: string;           // Used in OCR image mode (session/local)
  ocrTokens?: OcrWordToken[];      // Used in OCR image mode
}

export interface DocumentRecord {
  id: string;
  title: string;
  author?: string;
  fileType: SourceFileType;
  eraPreset: EraTonePreset;
  customEraNote?: string;
  totalPages: number;
  lastReadPage: number;
  createdAt: number;
  updatedAt: number;
}

/**
 * Core AI Contextual Translation Response
 */
export interface TranslationResult {
  /** Exact word or multi-word cluster/idiom detected in the sentence */
  targetCluster: string;
  /** True when hovered word belongs to a larger idiom, phrasal verb, or inseparable phrase */
  isIdiomOrPhrase: boolean;
  /** True if the single word loses/breaks meaning when translated in isolation */
  cannotTranslateAlone: boolean;
  /** Part of speech or grammatical role (e.g., "สำนวน (Idiom)", "สรรพนาม", "กริยา") */
  grammarRole: string;
  /** Primary natural Thai translation tailored to era, tone, and character status */
  contextualTranslation: string;
  /** Warning if a literal/dictionary translation would be wrong or misleading (null if not applicable) */
  literalTrap: string | null;
  /** Pronoun & social-status nuance for words like I/You/He/She (e.g., "ในบริบทนี้ใช้ 'ข้า' หรือ 'คุณท่าน' เพราะ...") */
  pronounNuance: string | null;
  /** Period/historical or literary nuance (e.g., 19th-century usage vs today) */
  eraNote: string | null;
  /** How a modern English speaker would express this idea today */
  modernEquivalent: string | null;
  /** Brief Thai explanation of how this word/cluster functions in the exact sentence */
  contextBreakdown: string;
}

export interface TranslationRequestPayload {
  hoveredWord: string;
  sentence: string;
  surroundingParagraph: string;
  eraPreset: EraTonePreset;
  customEraNote?: string;
  bookTitle?: string;
}

export interface SavedVocabItem {
  id: string;
  targetCluster: string;
  contextualTranslation: string;
  grammarRole: string;
  literalTrap: string | null;
  pronounNuance: string | null;
  eraNote: string | null;
  modernEquivalent: string | null;
  sourceSentence: string;
  bookTitle: string;
  eraPreset: EraTonePreset;
  isIdiomOrPhrase: boolean;
  createdAt: number;
}
