import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { ApiErrorCode } from "@/types/engine";

export interface GenerateInput {
  system: string;
  user: string;
  jsonSchema?: object;
  deep?: boolean;
  signal: AbortSignal;
}

export class ProviderError extends Error {
  constructor(
    public code: ApiErrorCode,
    public retryAfterSec?: number,
  ) {
    super(code);
  }
}

interface Candidate {
  model: string;
  stream: (input: GenerateInput) => Promise<AsyncIterable<string>>;
}

const list = (v: string | undefined, fallback: string) =>
  (v || fallback).split(",").map((s) => s.trim()).filter(Boolean);

function gemini(model: string, apiKey: string): Candidate {
  return {
    model,
    async stream({ system, user, jsonSchema, deep, signal }) {
      const ai = new GoogleGenAI({ apiKey });
      const res = await ai.models.generateContentStream({
        model,
        contents: user,
        config: {
          systemInstruction: system,
          // thinking tokens are billed and slow: keep them minimal except for "deep"
          thinkingConfig: { thinkingLevel: deep ? ThinkingLevel.MEDIUM : ThinkingLevel.MINIMAL },
          maxOutputTokens: 16384,
          ...(jsonSchema ? { responseMimeType: "application/json", responseJsonSchema: jsonSchema } : {}),
          abortSignal: signal,
        },
      });
      return (async function* () {
        for await (const chunk of res) if (chunk.text) yield chunk.text;
      })();
    },
  };
}

function openAiCompatible(model: string, apiKey: string, baseUrl: string): Candidate {
  return {
    model,
    async stream({ system, user, jsonSchema, signal }) {
      const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content: jsonSchema ? `${system}\nReply with ONE JSON object matching: ${JSON.stringify(jsonSchema)}` : system,
            },
            { role: "user", content: user },
          ],
          ...(jsonSchema ? { response_format: { type: "json_object" } } : {}),
        }),
      });
      if (!res.ok) throw Object.assign(new Error("fallback failed"), { status: res.status });
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = body.choices?.[0]?.message?.content ?? "";
      return (async function* () {
        yield content;
      })();
    },
  };
}

function candidates(deep: boolean): Candidate[] {
  const out: Candidate[] = [];
  const key = process.env.GEMINI_API_KEY;
  if (key) {
    const base = list(process.env.GEMINI_MODELS, "gemini-3.5-flash-lite,gemini-3.1-flash-lite");
    const models = deep ? [process.env.GEMINI_DEEP_MODEL || "gemini-3.8-flash", ...base] : base;
    out.push(...models.map((m) => gemini(m, key)));
  }
  const { FALLBACK_API_KEY: fk, FALLBACK_BASE_URL: url, FALLBACK_MODEL: fm } = process.env;
  if (fk && url && fm) out.push(openAiCompatible(fm, fk, url));
  return out;
}

/** model -> timestamp until which we skip it, so an exhausted model is not retried on every hover */
const coolingDown = new Map<string, number>();

/** Opens a stream on the first model that accepts the request. */
export async function openStream(input: GenerateInput): Promise<{ model: string; chunks: AsyncIterable<string> }> {
  const all = candidates(Boolean(input.deep));
  if (all.length === 0) throw new ProviderError("no_key");
  let quotaWait = Infinity;
  for (const c of all) {
    const until = coolingDown.get(c.model) ?? 0;
    if (until > Date.now()) {
      quotaWait = Math.min(quotaWait, Math.ceil((until - Date.now()) / 1000));
      continue;
    }
    try {
      return { model: c.model, chunks: await c.stream(input) };
    } catch (err) {
      if (input.signal.aborted) throw new ProviderError("upstream");
      const status = (err as { status?: number }).status;
      const message = err instanceof Error ? err.message : "";
      console.warn(`[translate] ${c.model} failed (${status ?? "?"})`);
      if (status === 429) {
        const daily = /PerDay/i.test(message);
        const hinted = Number(/retryDelay"?:\s*"?(\d+)/.exec(message)?.[1]);
        const wait = daily ? 3600 : hinted || 60;
        coolingDown.set(c.model, Date.now() + wait * 1000);
        quotaWait = Math.min(quotaWait, wait);
      } else if (status === 404) {
        coolingDown.set(c.model, Date.now() + 3600_000); // retired or unavailable model
      }
    }
  }
  if (quotaWait !== Infinity) throw new ProviderError("quota", quotaWait);
  throw new ProviderError("upstream");
}
