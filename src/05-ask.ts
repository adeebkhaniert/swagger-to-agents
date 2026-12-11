// Step 5: Retrieve the right cards, Augment the question with them, Generate an answer. That's RAG.
// Usage: node --env-file=.env src/05-ask.ts "your question"
import { search } from "./04-search.ts";
import { ask } from "../lib/gemini.ts";

const question = process.argv[2];

// R: retrieve the 3 most relevant cards
const cards = await search(question, 3);

// A: augment the question with those cards
const prompt = `You help software testers understand an API.
Answer the question using ONLY the API cards below.
If the cards don't contain the answer, say "I can't find that in the Swagger file."
Mention which endpoint you used.

API cards:
${cards.map((c: any) => c.text).join("\n\n")}

Question: ${question}`;

// G: generate the answer
console.log(`Question: ${question}\n`);
console.log(await ask(prompt));
console.log(`\nCards used: ${cards.map((c: any) => c.endpoint).join(" | ")}`);
