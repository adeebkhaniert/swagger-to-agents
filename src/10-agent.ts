// Step 10: an AI agent. It writes tests, runs them, reads the failures and fixes its own mistakes, in a loop.
// It may do some things alone. For others, it must ask you first, and you answer y or n (or n and a reason).
// Usage: node --env-file=.env src/10-agent.ts "GET /pet/findByTags" "POST /pet/{petId}"
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { createInterface } from "node:readline/promises";
import { chatWithTools } from "../lib/gemini.ts";

const BASE = "https://petstore3.swagger.io/api/v3/";   // the same address as playwright.config.ts
const MAX_STEPS = 30;                                   // a hard stop, so the agent can never run forever
const terminal = createInterface({ input: process.stdin, output: process.stdout });

// 1. The task: the cards for the endpoints we want tested.
const endpoints = process.argv.slice(2);
const cards = JSON.parse(readFileSync("data/cards.json", "utf8")).filter((c: any) => endpoints.includes(c.endpoint));
if (cards.length !== endpoints.length) {
  console.log("Some endpoints have no card. Check the spelling, e.g. \"GET /pet/findByTags\".");
  process.exit(1);
}

// 2. The tools. The AI only sees the name, the description and what to send. The code below decides what really happens.
const tools = [
  { name: "read_file", description: "Read a file of the project.",
    parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] } },
  { name: "run_tests", description: "Run one Playwright test file and get the results.",
    parameters: { type: "object", properties: { file: { type: "string" } }, required: ["file"] } },
  { name: "send_request", description: "Send one request to the Petstore API, to check something by hand. path is relative, e.g. pet/123.",
    parameters: { type: "object", properties: { method: { type: "string" }, path: { type: "string" }, body: { type: "string", description: "JSON, optional" } }, required: ["method", "path"] } },
  { name: "write_file", description: "Create or replace a file in api-tests/, or bugs.md. Send the whole file.",
    parameters: { type: "object", properties: { path: { type: "string" }, content: { type: "string" }, reason: { type: "string" } }, required: ["path", "content", "reason"] } },
  { name: "finish", description: "Stop, with a short report for the human.",
    parameters: { type: "object", properties: { report: { type: "string" } }, required: ["report"] } },
];

// 3. The rules of the job.
const system = `You are a careful test automation engineer working in a Playwright project. Your job: add API tests for the endpoints below.
How to work:
- First read the framework files (api-tests/pet-api.ts, test-data.ts, fixtures.ts, pet.spec.ts) and copy their style. Don't change them.
  Put your tests in ONE new file, api-tests/pet-more.spec.ts. If you need a new API call, write a small helper in that file.
- Only expect status codes that are written on a card. The server is shared: random IDs, and clean up everything you create.
- Run your tests. For every failure, answer three questions: Is the expectation on the card? Is the test data right?
  Does it fail the same way by hand (send_request)?
- If your test is wrong, fix the test. If the API is wrong, add the bug to bugs.md in the same format as the bugs there,
  and mark the test with test.fail and a note, like pet.spec.ts does. If the card is unclear, don't guess: say so in your report.
- Never change a test just to make it pass.
- When all tests pass or are marked as known bugs, call finish with a short report.

Endpoint cards:
${cards.map((c: any) => c.text).join("\n\n")}

Project files: ${["playwright.config.ts", "bugs.md", ...readdirSync("api-tests").map((f) => "api-tests/" + f)].join(", ")}`;

// 4. What each tool really does, and who decides.
async function askHuman(question: string): Promise<string | null> {
  const answer = (await terminal.question(`\n  ✋ ${question}\n     Allow? (y / n / n and a reason) > `)).trim();
  if (answer.toLowerCase() === "y") return null;                          // null means: allowed
  return answer.replace(/^n\s*/i, "") || "The human said no.";            // anything else: not allowed, and why
}

// What a file write would change: the whole file if it's new, or only the changed lines (a "diff") if it exists.
function preview(path: string, content: string): string {
  if (!existsSync(path)) return content.split("\n").map((l, i) => `     ${String(i + 1).padStart(3)} | ${l}`).join("\n");
  writeFileSync(`${tmpdir()}/proposed`, content);
  try {
    execSync(`git diff --no-index --no-color -U1 ${path} ${tmpdir()}/proposed`, { encoding: "utf8" });
    return "     (no changes)";
  } catch (e: any) {
    return String(e.stdout).split("\n").slice(4).map((l) => "     " + l).join("\n");   // git diff exits with 1 when files differ
  }
}

const readFiles = new Set<string>();                                      // the files the agent has seen in this run

async function runTool(name: string, args: any): Promise<string> {
  const path = String(args.path ?? args.file ?? "");
  const isFile = ["read_file", "run_tests", "write_file"].includes(name);   // send_request has an API path, not a file
  if (isFile && (path.includes("..") || path.includes(".env") || !/^[\w\-./]*$/.test(path))) return "Not allowed: that file is outside what you may touch.";

  if (name === "read_file") {
    if (!existsSync(path)) return `No file called ${path}.`;
    readFiles.add(path);
    return readFileSync(path, "utf8");
  }

  if (name === "run_tests") {
    try {
      return execSync(`npx playwright test ${path} --reporter=list`, { encoding: "utf8", stdio: "pipe" }).slice(-6000);
    } catch (e: any) {
      return String(e.stdout).slice(-6000);                               // failing tests: the output is still what we want
    }
  }

  if (name === "send_request") {
    if (String(args.path).includes("://")) return "Not allowed: only the Petstore API.";
    const method = String(args.method).toUpperCase();
    if (method !== "GET") {                                               // anything that changes data: ask first
      const no = await askHuman(`send ${method} ${args.path} ${args.body ?? ""}`);
      if (no) return `Not allowed. The human said: ${no}`;
    }
    const res = await fetch(BASE + args.path, { method, body: args.body,
      headers: { Accept: "application/json", ...(args.body ? { "Content-Type": "application/json" } : {}) } });
    return `HTTP ${res.status}\n${(await res.text()).slice(0, 2000)}`;
  }

  if (name === "write_file") {
    if (!(path.startsWith("api-tests/") || path === "bugs.md")) return "Not allowed: only api-tests/ and bugs.md.";
    if (["api-tests/pet-api.ts", "api-tests/test-data.ts", "api-tests/fixtures.ts", "api-tests/pet.spec.ts"].includes(path))
      return "Not allowed: the framework files stay as they are.";
    if (existsSync(path) && !readFiles.has(path))                         // added after the first runs: it can't keep what it never read
      return `Not allowed: ${path} already exists and you haven't read it. Read it first, then send the whole file.`;
    console.log(preview(path, String(args.content)));                    // you can't approve what you haven't read
    const no = await askHuman(`write ${path}: ${args.reason}`);
    if (no) return `Not allowed. The human said: ${no}`;
    writeFileSync(path, args.content);
    readFiles.add(path);                                                  // it wrote it, so it knows what's in it
    return `Saved ${path}.`;
  }
  return `There is no tool called ${name}.`;
}

// 5. The loop: ask the AI, do what it asks (if allowed), give it the results, repeat.
const contents: any[] = [{ role: "user", parts: [{ text: "Start." }] }];
for (let step = 1; step <= MAX_STEPS; step++) {
  const reply = await chatWithTools(system, contents, tools);
  contents.push(reply);                                                   // the AI's turn, unchanged
  const parts = reply.parts ?? [];
  for (const p of parts) if (p.text?.trim()) console.log(`\nAI: ${p.text.trim()}`);
  const calls = parts.filter((p: any) => p.functionCall).map((p: any) => p.functionCall);
  if (calls.length === 0) { contents.push({ role: "user", parts: [{ text: "Continue. Use a tool, or call finish." }] }); continue; }

  const results = [];
  for (const call of calls) {
    if (call.name === "finish") {
      console.log(`\n[step ${step}] finish\n\n${call.args.report}`);
      process.exit(0);
    }
    const shown = call.name === "write_file" ? call.args.path : JSON.stringify(call.args);
    console.log(`\n[step ${step}] ${call.name} ${shown}`);
    const result = await runTool(call.name, call.args);
    console.log("   " + result.split("\n").filter((l) => l.trim()).slice(-3).join("\n   "));   // the last lines, so we can follow along
    results.push({ functionResponse: { name: call.name, response: { result } } });
  }
  contents.push({ role: "user", parts: results });                         // the tools' answers go back to the AI
}
console.log(`\nStopped after ${MAX_STEPS} steps without finishing.`);
process.exit(1);
