// OpenAI, and every service that copies OpenAI's API: Azure OpenAI, OpenRouter, Groq, LM Studio,
// and Ollama (AI models running on your own computer, so nothing leaves it).
import type { AiSettings } from "../config.ts";
import { withRetries } from "./retry.ts";

function base(ai: AiSettings): string {
  if (ai.baseUrl) return ai.baseUrl.replace(/\/+$/, "");
  return ai.provider === "ollama" ? "http://localhost:11434/v1" : "https://api.openai.com/v1";
}

function headers(ai: AiSettings): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (ai.provider === "ollama" && !ai.key) return h;              // a local model needs no key
  if (!ai.key) throw new Error("Missing AI_API_KEY in your .env file.");
  if (/\.azure\.com/i.test(base(ai))) h["api-key"] = ai.key;      // Azure OpenAI uses its own header
  else h.Authorization = `Bearer ${ai.key}`;
  return h;
}

export async function ask(ai: AiSettings, prompt: string): Promise<string> {
  if (!ai.model) throw new Error(`Set AI_MODEL in your .env file to the ${ai.provider} model you want to use.`);
  const body: any = { model: ai.model, messages: [{ role: "user", content: prompt }], temperature: 0 };
  const send = () => fetch(`${base(ai)}/chat/completions`, { method: "POST", headers: headers(ai), body: JSON.stringify(body) });
  try {
    const data = await withRetries(ai.provider, send);
    return data.choices?.[0]?.message?.content ?? "";
  } catch (error: any) {
    // Some newer models only accept their default temperature. Ask again without it.
    if (error.status !== 400 || !/temperature/i.test(error.message)) throw error;
    delete body.temperature;
    const data = await withRetries(ai.provider, send);
    return data.choices?.[0]?.message?.content ?? "";
  }
}

export async function embed(ai: AiSettings, texts: string[], kind: "document" | "query"): Promise<number[][]> {
  const model = ai.model || (ai.provider === "ollama" ? "nomic-embed-text" : "text-embedding-3-small");
  // nomic-embed-text works best when told whether a text is a question or a document
  const prefix = /nomic/i.test(model) ? (kind === "query" ? "search_query: " : "search_document: ") : "";
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 100) {
    const data = await withRetries(ai.provider, () =>
      fetch(`${base(ai)}/embeddings`, {
        method: "POST",
        headers: headers(ai),
        body: JSON.stringify({ model, input: texts.slice(i, i + 100).map((t) => prefix + t) }),
      }),
    );
    out.push(...data.data.sort((a: any, b: any) => a.index - b.index).map((d: any) => d.embedding));
  }
  return out;
}
