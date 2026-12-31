import { z } from "zod";
import { guard } from "@/lib/apiGuard";
import { resultSchema } from "@/lib/glossParser";
import { openStream, ProviderError } from "@/lib/providers";
import { buildWordUserPrompt, RESULT_JSON_SCHEMA, WORD_SYSTEM } from "@/lib/translationPrompt";

export const runtime = "nodejs";
export const maxDuration = 60;

const body = z.object({
  hoveredWord: z.string().min(1).max(100),
  sentence: z.string().min(1).max(2000),
  surroundingParagraph: z.string().max(4000),
  eraPreset: z.enum(["general", "19th_century_russian_classic", "victorian_classic", "modern_fiction", "philosophy_academic", "casual_contemporary", "custom"]),
  customEraNote: z.string().max(500).optional(),
  bookTitle: z.string().max(200).optional(),
  deep: z.boolean().optional(),
});

export async function POST(req: Request) {
  const blocked = await guard(req);
  if (blocked) return blocked;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ code: "bad_request" }, { status: 400 });
  try {
    const { chunks, model } = await openStream({
      system: WORD_SYSTEM,
      user: buildWordUserPrompt(parsed.data),
      jsonSchema: RESULT_JSON_SCHEMA,
      deep: parsed.data.deep,
      signal: req.signal,
    });
    let raw = "";
    for await (const c of chunks) raw += c;
    const result = resultSchema.safeParse(JSON.parse(raw));
    if (!result.success) throw new ProviderError("upstream");
    return Response.json(result.data, { headers: { "X-Model": model } });
  } catch (err) {
    const e = err instanceof ProviderError ? err : new ProviderError("upstream");
    const status = e.code === "quota" ? 429 : e.code === "no_key" ? 503 : 502;
    return Response.json({ code: e.code, retryAfterSec: e.retryAfterSec }, { status });
  }
}
