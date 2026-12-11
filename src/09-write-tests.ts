// Step 9: ask the AI to write Playwright tests in OUR framework's style, for a group of endpoints.
// Usage: node --env-file=.env src/09-write-tests.ts /store
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { ask } from "../lib/gemini.ts";

const group = process.argv[2];   // e.g. "/store": every endpoint whose path starts with it

// 1. The documentation: the cards for this group of endpoints, and nothing else.
const cards = JSON.parse(readFileSync("data/cards.json", "utf8"));
const ours = cards.filter((c: any) => c.endpoint.split(" ")[1].startsWith(group));
if (ours.length === 0) {
  console.log(`No endpoints start with "${group}". Try "/store" or "/user".`);
  process.exit(1);
}

// 2. The examples: our own framework files, so the AI copies our style instead of inventing one.
const examples = ["pet-api.ts", "test-data.ts", "fixtures.ts", "pet.spec.ts"]
  .map((name) => `=== FILE: api-tests/${name} ===\n${readFileSync(`api-tests/${name}`, "utf8")}`)
  .join("\n");

const name = group.replace(/\W/g, "");   // "/store" becomes "store"

const prompt = `You are an experienced test automation engineer. Write Playwright API tests for the endpoints below.

Rules:
- Use ONLY the endpoint cards below. Only expect status codes that are written on a card.
- Follow the style of the example files exactly: an API client class that is the only place with addresses,
  a function that makes fresh test data with random IDs, cleanup of everything a test creates,
  and short tests that read like sentences.
- Read each card's description carefully. If it limits which IDs are valid, your test data must respect it.
- The server is shared with other people. Never use a fixed ID, and never use IDs that may already exist.
- Reuse the helpers in the example files (like expectRejected) instead of writing your own.
- Every order or object a test sends must come from the test data function, so the cleanup can delete it.
- Don't change the example files. Write exactly two new files:
  api-tests/${name}-api.ts (the API client and the test data function) and
  api-tests/${name}.spec.ts (the fixture and the tests). Make the fixture in the spec file
  by extending "test" from "./fixtures.ts".
- Start each file with a line "=== FILE: <path> ===". No markdown, no explanations.

Endpoint cards:
${ours.map((c: any) => c.text).join("\n\n")}

Example files:
${examples}`;

console.log(`Asking the AI to write tests for ${ours.length} endpoints...\n`);
const answer = await ask(prompt);

// 3. Save the files. Only the two new files we asked for, and never over an existing file.
const allowed = [`api-tests/${name}-api.ts`, `api-tests/${name}.spec.ts`];
const parts = answer.split(/^=== FILE: (.+?) ===$/m).slice(1);
for (let i = 0; i < parts.length; i += 2) {
  const path = parts[i].trim();
  const code = parts[i + 1].replace(/^\s*```\w*\n|```\s*$/g, "").trim() + "\n";
  if (!allowed.includes(path)) { console.log(`Skipped ${path}: not a file we asked for.`); continue; }
  if (existsSync(path)) { console.log(`Skipped ${path}: it already exists.`); continue; }
  writeFileSync(path, code);
  console.log(`Wrote ${path} (${code.split("\n").length - 1} lines)`);
}
