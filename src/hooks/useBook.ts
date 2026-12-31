"use client";

/** Opens files, pages through them and remembers where the reader stopped. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { DEMO_TITLE, SAMPLE_PARAGRAPHS } from "@/lib/demoData";
import { recognize } from "@/lib/ocrEngine";
import { extractParagraphs, openPdf, renderPageImage } from "@/lib/pdfParser";
import { storage } from "@/lib/storage";
import { tokenize } from "@/lib/tokenizer";
import { hash, idbDelete, idbGet, idbPut } from "@/lib/translationCache";
import type { DocumentPage, DocumentRecord, EraTonePreset, SourceFileType } from "@/types/schema";

type Source = { kind: "pdf"; pdf: PDFDocumentProxy } | { kind: "image"; url: string } | { kind: "sample" };

const toDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export function useBook() {
  const [record, setRecord] = useState<DocumentRecord | null>(null);
  const [page, setPage] = useState<DocumentPage | null>(null);
  const [nextSentences, setNextSentences] = useState<string[] | undefined>();
  const [progress, setProgress] = useState<{ label: string; ratio: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shelf, setShelf] = useState<DocumentRecord[]>([]);
  const source = useRef<Source | null>(null);
  const recordRef = useRef<DocumentRecord | null>(null);
  const ocrPages = useRef(new Map<number, DocumentPage>());
  const turn = useRef(0);

  const refreshShelf = useCallback(() => storage.listDocuments().then(setShelf), []);
  useEffect(() => void refreshShelf(), [refreshShelf]);

  const commit = useCallback((next: DocumentRecord) => {
    recordRef.current = next;
    setRecord(next);
    if (source.current?.kind !== "sample") void storage.saveDocument(next);
  }, []);

  const show = useCallback(
    async (n: number) => {
      const src = source.current;
      const rec = recordRef.current;
      if (!src || !rec) return;
      const mine = ++turn.current;
      const stale = () => mine !== turn.current;
      const number = Math.min(Math.max(1, n), rec.totalPages);
      setError(null);
      setPage(null);
      setNextSentences(undefined);
      try {
        let result: DocumentPage;
        let paragraphs: string[] = [];
        if (src.kind === "sample") paragraphs = SAMPLE_PARAGRAPHS;
        if (src.kind === "pdf") {
          setProgress({ label: "กำลังเปิดหน้า", ratio: 0.2 });
          paragraphs = await extractParagraphs(src.pdf, number);
        }
        const isText = src.kind === "sample" || paragraphs.join("").length >= 30;
        if (isText) result = { pageNumber: number, mode: "text", ...tokenize(paragraphs) };
        else {
          const cached = ocrPages.current.get(number);
          if (cached) result = cached;
          else {
            const image = src.kind === "image" ? src.url : src.kind === "pdf" ? await renderPageImage(src.pdf, number) : "";
            if (stale()) return;
            setProgress({ label: "กำลังอ่านตัวอักษรจากภาพ", ratio: 0 });
            const ocr = await recognize(image, (ratio) => !stale() && setProgress({ label: "กำลังอ่านตัวอักษรจากภาพ", ratio }));
            result = { pageNumber: number, mode: "ocr-image", sentences: ocr.sentences, ocrTokens: ocr.tokens, imageDataUrl: image };
            ocrPages.current.set(number, result);
          }
        }
        if (stale()) return;
        setPage(result);
        commit({ ...recordRef.current!, lastReadPage: number, updatedAt: Date.now() });
        window.scrollTo({ top: 0 });
        if (src.kind === "pdf" && result.mode === "text" && number < rec.totalPages) {
          const next = tokenize(await extractParagraphs(src.pdf, number + 1)).sentences;
          if (!stale()) setNextSentences(next);
        }
      } catch (err) {
        console.error(err);
        if (!stale()) setError("เปิดหน้านี้ไม่สำเร็จ ลองอีกครั้ง (OCR ครั้งแรกต้องต่ออินเทอร์เน็ตเพื่อโหลดชุดภาษา)");
      } finally {
        if (!stale()) setProgress(null);
      }
    },
    [commit],
  );

  const load = useCallback(
    async (file: Blob, name: string, era: EraTonePreset, existing?: DocumentRecord) => {
      setError(null);
      setProgress({ label: "กำลังเปิดไฟล์", ratio: 0.1 });
      try {
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(name);
        if (!isPdf && !/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error("unsupported");
        let totalPages = 1;
        let fileType: SourceFileType = "image";
        if (isPdf) {
          const pdf = await openPdf(await file.arrayBuffer());
          source.current = { kind: "pdf", pdf };
          totalPages = pdf.numPages;
          fileType = (await extractParagraphs(pdf, 1)).join("").length >= 30 ? "pdf-text" : "pdf-scan";
        } else source.current = { kind: "image", url: await toDataUrl(file) };
        ocrPages.current.clear();
        const now = Date.now();
        const rec: DocumentRecord = existing ?? {
          id: hash(`${name}:${file.size}`),
          title: name.replace(/\.[^.]+$/, ""),
          fileType,
          eraPreset: era,
          totalPages,
          lastReadPage: 1,
          createdAt: now,
          updatedAt: now,
        };
        const known = existing ?? (await storage.listDocuments()).find((d) => d.id === rec.id);
        commit(known ?? rec);
        await idbPut("files", rec.id, file);
        await show((known ?? rec).lastReadPage);
        void refreshShelf();
      } catch (err) {
        console.error(err);
        source.current = null;
        setProgress(null);
        setError("เปิดไฟล์นี้ไม่ได้ รองรับ PDF (ที่ไม่ติดรหัสผ่าน), PNG, JPG และ WEBP");
      }
    },
    [commit, show, refreshShelf],
  );

  const openSample = useCallback(() => {
    source.current = { kind: "sample" };
    const now = Date.now();
    recordRef.current = {
      id: "sample",
      title: DEMO_TITLE,
      author: "Fyodor Dostoevsky",
      fileType: "pdf-text",
      eraPreset: "19th_century_russian_classic",
      totalPages: 1,
      lastReadPage: 1,
      createdAt: now,
      updatedAt: now,
    };
    void show(1);
  }, [show]);

  const openSaved = useCallback(
    async (doc: DocumentRecord) => {
      const file = await idbGet<Blob>("files", doc.id);
      if (!file) return setError("ไม่พบไฟล์ในเครื่องนี้ กรุณาอัปโหลดไฟล์เดิมอีกครั้ง");
      const name = file instanceof File ? file.name : doc.fileType === "image" ? doc.title : `${doc.title}.pdf`;
      await load(file, name, doc.eraPreset, doc);
    },
    [load],
  );

  const remove = useCallback(
    async (doc: DocumentRecord) => {
      await storage.removeDocument(doc.id);
      await idbDelete("files", doc.id);
      await refreshShelf();
    },
    [refreshShelf],
  );

  const setEra = useCallback(
    (eraPreset: EraTonePreset, customEraNote: string) => {
      if (recordRef.current) commit({ ...recordRef.current, eraPreset, customEraNote, updatedAt: Date.now() });
    },
    [commit],
  );

  const close = useCallback(() => {
    turn.current += 1;
    source.current = null;
    recordRef.current = null;
    setRecord(null);
    setPage(null);
    setProgress(null);
    setError(null);
    void refreshShelf();
  }, [refreshShelf]);

  return { record, page, nextSentences, progress, error, shelf, load, openSample, openSaved, remove, show, setEra, close };
}
