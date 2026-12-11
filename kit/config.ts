// All settings come from the .env file, so you never have to change the code for your own project.
// See .env.example for every setting, with examples.

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The project folder, so relative paths work even when an AI assistant starts the MCP server from somewhere else.
const ROOT = fileURLToPath(new URL("..", import.meta.url));

export type Provider = "gemini" | "openai" | "ollama" | "claude" | "none";
const PROVIDERS = ["gemini", "openai", "ollama", "claude", "none"];

function env(name: string, fallback = ""): string {
  return (process.env[name] ?? "").trim() || fallback;
}

function provider(name: string, value: string): Provider {
  if (!PROVIDERS.includes(value)) {
    throw new Error(`${name}="${value}" is not supported. Use one of: ${PROVIDERS.join(", ")}.`);
  }
  return value as Provider;
}

const chatProvider = provider("AI_PROVIDER", env("AI_PROVIDER", "gemini"));
// Claude has no embedding model of its own, so it needs another provider for search (or "none" = keyword search).
const embedProvider = provider("EMBED_PROVIDER", env("EMBED_PROVIDER", chatProvider === "claude" ? "" : chatProvider) || "none");
const sameProvider = embedProvider === chatProvider;
const geminiKey = env("GEMINI_API_KEY");   // still works, so episode 1 and 2 projects keep running

export const config = {
  spec: env("SPEC"),                       // a URL or a file path, JSON or YAML, OpenAPI 3 or Swagger 2.0
  specHeader: env("SPEC_HEADER"),          // optional, e.g. "Authorization: Bearer abc123" for private docs
  dataDir: resolve(ROOT, env("DATA_DIR", "data/my-api")),
  topK: Number(env("TOP_K", "3")),         // how many cards to give the AI for each question
  chat: {
    provider: chatProvider,
    model: env("AI_MODEL"),
    key: env("AI_API_KEY") || (chatProvider === "gemini" ? geminiKey : ""),
    baseUrl: env("AI_BASE_URL"),
  },
  embed: {
    provider: embedProvider,
    model: env("EMBED_MODEL"),
    key: env("EMBED_API_KEY") || (sameProvider ? env("AI_API_KEY") : "") || (embedProvider === "gemini" ? geminiKey : ""),
    baseUrl: env("EMBED_BASE_URL") || (sameProvider ? env("AI_BASE_URL") : ""),
  },
};

export type AiSettings = typeof config.chat;
