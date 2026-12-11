// Step 7: ask the AI to design tests for one endpoint, using only that endpoint's card.
// Usage: node --env-file=.env src/07-test-ideas.ts "POST /pet"
import { readFileSync } from "node:fs";
import { ask } from "../lib/gemini.ts";

const endpoint = process.argv[2];

// We already know which endpoint we want, so we don't need to search: we take its card directly.
const cards = JSON.parse(readFileSync("data/cards.json", "utf8"));
const card = cards.find((c: any) => c.endpoint === endpoint);
if (!card) {
  console.log(`No card for "${endpoint}". Check the spelling, e.g. "POST /pet".`);
  process.exit(1);
}

const prompt = `You are an experienced software tester. Design API tests for the endpoint below, using ONLY its card.
List 6 to 8 test cases. For each one, write: a short title, what to send, and the expected status code.
Cover the normal case, a missing required field, a value outside the allowed list, and an ID that doesn't exist (if the endpoint has one).
Only expect status codes that are written on the card. If the card doesn't say which error code to expect, write "not documented" instead of guessing.
Keep each test case to two lines. No introduction, no summary.

Card:
${card.text}`;

console.log(`Test ideas for ${endpoint}\n`);
console.log((await ask(prompt)).trim());
