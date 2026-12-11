// Step 4: find the cards whose meaning is closest to a question.
// Usage: node --env-file=.env src/04-search.ts "how do I add a new pet?"
import { readFileSync } from "node:fs";
import { embed } from "../lib/gemini.ts";

const index = JSON.parse(readFileSync("data/index.json", "utf8"));

// How close two lists of numbers are: 1 means "same meaning", around 0 means "unrelated".
export function similarity(a: number[], b: number[]): number {
  let dot = 0, lenA = 0, lenB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    lenA += a[i] * a[i];
    lenB += b[i] * b[i];
  }
  return dot / (Math.sqrt(lenA) * Math.sqrt(lenB));
}

export async function search(question: string, top = 3) {
  const [q] = await embed([question], "RETRIEVAL_QUERY");
  return index
    .map((card: any) => ({ ...card, score: similarity(q, card.vector) }))
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, top);
}

// Only run this part when the file is started directly (not when another file imports search).
if (import.meta.url === `file://${process.argv[1]}`) {
  const question = process.argv[2];
  console.log(`Question: ${question}\n`);
  for (const hit of await search(question)) {
    console.log(`${hit.score.toFixed(3)}  ${hit.endpoint}`);
  }
}
