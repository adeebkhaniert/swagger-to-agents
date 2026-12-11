// One place that picks the AI provider from your .env settings.
// The rest of the code only calls ask() and embed(), so it works the same with every provider.
import { config } from "./config.ts";
import * as gemini from "./providers/gemini.ts";
import * as openai from "./providers/openai.ts";
import * as claude from "./providers/claude.ts";

export async function ask(prompt: string): Promise<string> {
  const ai = config.chat;
  if (ai.provider === "gemini") return gemini.ask(ai, prompt);
  if (ai.provider === "openai" || ai.provider === "ollama") return openai.ask(ai, prompt);
  if (ai.provider === "claude") return claude.ask(ai, prompt);
  throw new Error('AI_PROVIDER is "none", so there is no AI to answer. Set AI_PROVIDER in your .env file.');
}

export async function embed(texts: string[], kind: "document" | "query"): Promise<number[][]> {
  const ai = config.embed;
  if (ai.provider === "gemini") return gemini.embed(ai, texts, kind);
  if (ai.provider === "openai" || ai.provider === "ollama") return openai.embed(ai, texts, kind);
  throw new Error(`No embedding model for "${ai.provider}". Set EMBED_PROVIDER to gemini, openai or ollama, or to none.`);
}

// A short label saved with the index, so we notice when someone switches the embedding model.
export function embedLabel(): string {
  const { provider, model } = config.embed;
  if (provider === "none") return "none (keyword search)";
  const fallback = provider === "gemini" ? "gemini-embedding-001" : provider === "ollama" ? "nomic-embed-text" : "text-embedding-3-small";
  return `${provider}/${model || fallback}`;
}
