import { z } from "zod";
import { guard } from "@/lib/apiGuard";
import { parseGlossLine } from "@/lib/glossParser";
import { openStream, ProviderError } from "@/lib/providers";
import { buildPageUserPrompt, PAGE_SYSTEM } from "@/lib/translationPrompt";
import type { PageStreamEvent } from "@/types/engine";

export const runtime = "nodejs";
export const maxDuration = 60;

const body = z
  .object({
    sentences: z.array(z.object({ i: z.number().int().min(0), text: z.string().min(1).max(3000) })).min(1).max(120),
    eraPreset: z.enum(["general", "19th_century_russian_classic", "victorian_classic", "modern_fiction", "philosophy_academic", "casual_contemporary", "custom"]),
    customEraNote: z.string().max(500).optional(),
    bookTitle: z.string().max(200).optional(),
  })
  .refine((b) => b.sentences.reduce((n, s) => n + s.text.length, 0) <= 6000);

/** Streams NDJSON so the first words are hoverable about a second after the page opens. */
export async function POST(req: Request) {
  const blocked = await guard(req);
  if (blocked) return blocked;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ code: "bad_request" }, { status: 400 });
  const { sentences, eraPreset, customEraNote, bookTitle } = parsed.data;

  let opened;
  try {
    opened = await openStream({
      system: PAGE_SYSTEM,
      user: buildPageUserPrompt(sentences, eraPreset, customEraNote, bookTitle),
      signal: req.signal,
    });
  } catch (err) {
    const e = err instanceof ProviderError ? err : new ProviderError("upstream");
    const status = e.code === "quota" ? 429 : e.code === "no_key" ? 503 : 502;
    return Response.json({ code: e.code, retryAfterSec: e.retryAfterSec }, { status });
  }

  const { chunks, model } = opened;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: PageStreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      let buffer = "";
      const flush = (line: string) => {
        const entry = parseGlossLine(line);
        if (entry) send({ type: "entry", entry });
      };
      try {
        for await (const chunk of chunks) {
          buffer += chunk;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          lines.forEach(flush);
        }
        flush(buffer);
        send({ type: "done", model, complete: true });
      } catch {
        if (!req.signal.aborted) send({ type: "error", code: "upstream" });
      }
      try {
        controller.close();
      } catch {
        /* client already gone */
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
