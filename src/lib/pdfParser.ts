import type { PDFDocumentProxy } from "pdfjs-dist";

export async function openPdf(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjs.getDocument({ data }).promise;
}

export interface TextLine {
  text: string;
  y: number;
  x: number;
  height: number;
}

/** Joins lines into paragraphs and repairs words hyphenated across lines ("in-\ncredible"). */
export function linesToParagraphs(lines: TextLine[]): string[] {
  // drop bare page numbers
  const body = lines.filter((l) => !/^\s*[-–—]?\s*\d{1,4}\s*[-–—]?\s*$/.test(l.text));
  if (body.length === 0) return [];
  const gaps = body.slice(1).map((l, i) => Math.abs(body[i].y - l.y)).sort((a, b) => a - b);
  const typicalGap = gaps[Math.floor(gaps.length / 2)] ?? 0;
  const left = Math.min(...body.map((l) => l.x));
  const paragraphs: string[] = [];
  let current = "";
  body.forEach((line, i) => {
    const prev = body[i - 1];
    const newParagraph =
      prev &&
      (Math.abs(prev.y - line.y) > typicalGap * 1.45 ||
        (line.x - left > line.height * 1.2 && prev.x - left < line.height * 0.5 && /[.!?"”’']\s*$/.test(prev.text)));
    if (newParagraph && current) {
      paragraphs.push(current);
      current = "";
    }
    const text = line.text.replace(/\s+/g, " ").trim();
    if (!current) current = text;
    else if (/\p{Ll}[-\u00ad]$/u.test(current) && /^\p{Ll}/u.test(text)) current = current.slice(0, -1) + text;
    else current += " " + text;
  });
  if (current) paragraphs.push(current);
  return paragraphs.map((p) => p.replace(/\u00ad/g, ""));
}

export async function extractParagraphs(pdf: PDFDocumentProxy, pageNumber: number): Promise<string[]> {
  const page = await pdf.getPage(pageNumber);
  const content = await page.getTextContent();
  const lines: TextLine[] = [];
  let current: TextLine | null = null;
  let endX = 0;
  for (const item of content.items) {
    if (!("str" in item)) continue;
    const [, , , , x, y] = item.transform as number[];
    const height = item.height || 10;
    if (current && Math.abs(current.y - y) < height * 0.5) {
      const gap = x - endX > height * 0.18 && !current.text.endsWith(" ") ? " " : "";
      current.text += gap + item.str;
    } else if (item.str.trim()) {
      current = { text: item.str, x, y, height };
      lines.push(current);
    }
    if (item.str.trim()) endX = x + item.width;
  }
  return linesToParagraphs(lines);
}

export async function renderPageImage(pdf: PDFDocumentProxy, pageNumber: number): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: Math.min(2.5, 1600 / base.width) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.9);
}
