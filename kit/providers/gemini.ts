// Google Gemini (free key at aistudio.google.com).
import type { AiSettings } from "../config.ts";
import { withRetries } from "./retry.ts";

const API = "https://generativelanguage.googleapis.com/v1beta/models";

function key(ai: AiSettings): string {
  if (!ai.key) throw new Error("Missing AI_API_KEY (or GEMINI_API_KEY) in your .env file.");
  return ai.key;
}

export async function ask(ai: AiSettings, prompt: string): Promise<string> {
  const model = ai.model || "gemini-3.1-flash-lite";
  const data = await withRetries("Gemini", () =>
    fetch(`${API}/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key(ai), "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0 } }),
    }),
  );
  return (data.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
}

export async function embed(ai: AiSettings, texts: string[], kind: "document" | "query"): Promise<number[][]> {
  const model = ai.model || "gemini-embedding-001";
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 100) {                 // Gemini takes up to 100 texts per request
    const data = await withRetries("Gemini", () =>
      fetch(`${API}/${model}:batchEmbedContents`, {
        method: "POST",
        headers: { "x-goog-api-key": key(ai), "Content-Type": "application/json" },
        body: JSON.stringify({
          requests: texts.slice(i, i + 100).map((text) => ({
            model: `models/${model}`,
            content: { parts: [{ text }] },
            taskType: kind === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT",
            outputDimensionality: 768,
          })),
        }),
      }),
    );
    out.push(...data.embeddings.map((e: { values: number[] }) => e.values));
  }
  return out;
}
