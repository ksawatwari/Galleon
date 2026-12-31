import type { Worker } from "tesseract.js";
import { cleanWord, splitSentences } from "./tokenizer";
import type { NormalizedBBox, OcrWordToken } from "@/types/schema";

export interface RawBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const toPct = (b: RawBox, width: number, height: number): NormalizedBBox => ({
  xPct: (b.x0 / width) * 100,
  yPct: (b.y0 / height) * 100,
  wPct: ((b.x1 - b.x0) / width) * 100,
  hPct: ((b.y1 - b.y0) / height) * 100,
});

let workerPromise: Promise<Worker> | null = null;
let onProgress: (ratio: number) => void = () => {};

function getWorker(): Promise<Worker> {
  workerPromise ??= import("tesseract.js")
    .then(({ createWorker }) =>
      createWorker("eng", 1, {
        logger: (m) => {
          if (m.status === "recognizing text") onProgress(m.progress);
        },
      }),
    )
    .catch((err) => {
      workerPromise = null;
      throw err;
    });
  return workerPromise;
}

const imageSize = (src: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not read the image"));
    img.src = src;
  });

export async function recognize(
  imageDataUrl: string,
  progress: (ratio: number) => void,
): Promise<{ sentences: string[]; tokens: OcrWordToken[] }> {
  const { width, height } = await imageSize(imageDataUrl);
  onProgress = progress;
  const worker = await getWorker();
  const { data } = await worker.recognize(imageDataUrl, {}, { blocks: true });
  const sentences: string[] = [];
  const tokens: OcrWordToken[] = [];
  for (const block of data.blocks ?? []) {
    for (const paragraph of block.paragraphs) {
      const words = paragraph.lines.flatMap((l) => l.words).filter((w) => w.text.trim());
      // join words split by a hyphen at line end so the model sees the whole word
      let joined = "";
      for (const w of words) joined = /\p{Ll}-$/u.test(joined) ? joined.slice(0, -1) + w.text : joined ? `${joined} ${w.text}` : w.text;
      const local = splitSentences(joined);
      const base = sentences.length;
      sentences.push(...local);
      let s = 0;
      let cursor = 0;
      let carry = "";
      for (const w of words) {
        const hyphenHead = /\p{Ll}-$/u.test(w.text);
        const full = carry + (hyphenHead ? w.text.slice(0, -1) : w.text);
        let at = local[s]?.indexOf(full, cursor) ?? -1;
        while (!hyphenHead && at < 0 && s < local.length - 1) {
          s += 1;
          cursor = 0;
          at = local[s].indexOf(full);
        }
        if (hyphenHead) carry = full;
        else {
          carry = "";
          if (at >= 0) cursor = at + full.length;
        }
        const clean = cleanWord(w.text);
        tokens.push({
          index: tokens.length,
          text: w.text,
          cleanWord: clean,
          sentenceIndex: base + s,
          isWord: clean.length > 0,
          bbox: toPct(w.bbox, width, height),
          confidence: w.confidence,
        });
      }
    }
  }
  return { sentences, tokens };
}
