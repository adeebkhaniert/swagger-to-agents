// Step 3: give every card a list of numbers that captures its meaning (an "embedding").
import { readFileSync, writeFileSync } from "node:fs";
import { embed } from "../lib/gemini.ts";

const cards = JSON.parse(readFileSync("data/cards.json", "utf8"));

const vectors = await embed(cards.map((c: any) => c.text), "RETRIEVAL_DOCUMENT");

const index = cards.map((card: any, i: number) => ({ ...card, vector: vectors[i] }));
writeFileSync("data/index.json", JSON.stringify(index));

console.log(`Saved ${index.length} cards, each with ${vectors[0].length} numbers.`);
console.log(`First numbers of card 1 (${cards[0].endpoint}):`, vectors[0].slice(0, 5).map((n) => n.toFixed(3)));
