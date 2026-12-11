// Step 6: a chatbot you can have a conversation with. It remembers what you said before.
// Usage: node --env-file=.env src/06-chat.ts      (type "bye" to stop)
import * as readline from "node:readline/promises";
import { search } from "./04-search.ts";
import { ask } from "../lib/gemini.ts";

// One question and its answer. The whole conversation is a list of these.
export type Turn = { question: string; answer: string };

// Write the conversation so far as plain text, so we can show it to the AI.
function asText(history: Turn[]): string {
  if (history.length === 0) return "(this is the first question)";
  return history.map((turn) => `Tester: ${turn.question}\nAssistant: ${turn.answer}`).join("\n\n");
}

// Follow-up questions like "and how do I remove them?" don't say WHAT "them" is,
// so searching for them finds the wrong cards. Ask the AI to rewrite the question so it stands on its own.
export async function rewrite(question: string, history: Turn[]): Promise<string> {
  if (history.length === 0) return question;      // the first question has nothing to refer back to
  const prompt = `Rewrite the tester's new question so it makes sense on its own, without the conversation.
Replace words like "it", "them", "that" and "one" with what they refer to.
Reply with only the rewritten question.

Conversation so far:
${asText(history)}

New question: ${question}`;
  return (await ask(prompt)).trim();
}

// Answer one question, using the conversation so far.
export async function reply(question: string, history: Turn[]) {
  const searchFor = await rewrite(question, history);

  // R: retrieve the 3 most relevant cards
  const cards = await search(searchFor, 3);

  // A: augment the question with those cards, and with the conversation so far
  const prompt = `You help software testers understand an API.
Answer the question using ONLY the API cards below.
If the cards don't contain the answer, say "I can't find that in the Swagger file."
Mention which endpoint you used.

Conversation so far:
${asText(history)}

API cards:
${cards.map((c: any) => c.text).join("\n\n")}

Question: ${question}`;

  // G: generate the answer
  const answer = await ask(prompt);
  return { answer, searchFor, cards: cards.map((c: any) => c.endpoint) };
}

// The chat itself: ask, answer, remember, repeat.
if (import.meta.url === `file://${process.argv[1]}`) {
  const chat = readline.createInterface({ input: process.stdin });
  const history: Turn[] = [];
  console.log('Ask me about the Petstore API. Type "bye" to stop.\n');
  process.stdout.write("You: ");
  for await (const question of chat) {          // wait for each line you type
    if (question.trim().toLowerCase() === "bye") break;
    const { answer, searchFor, cards } = await reply(question, history);
    if (searchFor !== question) console.log(`(Searched for: ${searchFor})`);
    console.log(`\nBot: ${answer.trim()}\n(Cards used: ${cards.join(" | ")})\n`);
    history.push({ question, answer });
    process.stdout.write("You: ");
  }
  chat.close();
}
