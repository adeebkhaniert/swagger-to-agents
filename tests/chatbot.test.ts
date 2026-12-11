// Step 7: test the chatbot.
// The AI doesn't always answer with exactly the same words, so we don't compare whole answers.
// Instead we check the things that MUST be true: the right card was found, the right endpoint
// is named, the key facts are there, and it refuses questions the Swagger file can't answer.
// Usage: node --env-file=.env --test tests/chatbot.test.ts
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { search } from "../src/04-search.ts";
import { reply, rewrite } from "../src/06-chat.ts";

const REFUSAL = "I can't find that in the Swagger file";

// Does the answer contain this text? (ignore upper/lower case and curly apostrophes)
function mentions(answer: string, text: string): boolean {
  const clean = (s: string) => s.toLowerCase().replaceAll("’", "'");
  return clean(answer).includes(clean(text));
}

// 1. Search: is the right card among the 3 we give the AI? No chat AI involved, so these are fast and cheap.
describe("search finds the right card", () => {
  const cases = [
    ["How do I add a new pet?", "POST /pet"],
    ["How do I cancel an order?", "DELETE /store/order/{orderId}"],
    ["How do I log in?", "GET /user/login"],
    ["Show me all pets that are sold", "GET /pet/findByStatus"],
    ["How do I upload a photo of my pet?", "POST /pet/{petId}/uploadImage"],
    ["How many pets are available in the store?", "GET /store/inventory"],
    ["How do I add many users at once?", "POST /user/createWithList"],
    ["How do I find pets with a certain tag?", "GET /pet/findByTags"],
  ];
  for (const [question, endpoint] of cases) {
    test(`"${question}" → ${endpoint}`, async () => {
      const found = (await search(question, 3)).map((card: any) => card.endpoint);
      assert.ok(found.includes(endpoint), `found ${found.join(" | ")}`);
    });
  }
});

// 2. Follow-up questions: after rewriting, does search find the right card?
describe("follow-up questions find the right card", () => {
  test('"And how do I remove them?" after creating a user → DELETE /user/{username}', async () => {
    const history = [{ question: "How do I create a new user?", answer: "Use the POST /user endpoint." }];
    const searchFor = await rewrite("And how do I remove them?", history);
    const found = (await search(searchFor, 3)).map((card: any) => card.endpoint);
    assert.ok(found.includes("DELETE /user/{username}"), `searched for "${searchFor}", found ${found.join(" | ")}`);
  });

  test('"And how do I check on it later?" after placing an order → GET /store/order/{orderId}', async () => {
    const history = [{ question: "How do I place an order for a pet?", answer: "Use the POST /store/order endpoint." }];
    const searchFor = await rewrite("And how do I check on it later?", history);
    const found = (await search(searchFor, 3)).map((card: any) => card.endpoint);
    assert.ok(found.includes("GET /store/order/{orderId}"), `searched for "${searchFor}", found ${found.join(" | ")}`);
  });
});

// 3. Answers: does the full chatbot give the facts a tester needs?
describe("answers contain the key facts", () => {
  test("names the endpoint for adding a pet", async () => {
    const { answer } = await reply("How do I add a new pet?", []);
    assert.ok(mentions(answer, "POST /pet"), answer);
  });

  test("lists the required fields for a new pet", async () => {
    const { answer } = await reply("Which fields are required to create a pet?", []);
    for (const field of ["name", "photoUrls"]) assert.ok(mentions(answer, field), answer);
  });

  test("lists the status values you can search pets by", async () => {
    const { answer } = await reply("Which status values can I use to find pets?", []);
    for (const status of ["available", "pending", "sold"]) assert.ok(mentions(answer, status), answer);
  });
});

// 4. Trap questions: things that sound real but are NOT in the Swagger file. The chatbot must refuse.
describe("refuses what the Swagger file doesn't cover", () => {
  for (const question of ["How do I delete a user's credit card?", "How do I add several pets in one request?"]) {
    test(`"${question}"`, async () => {
      const { answer } = await reply(question, []);
      assert.ok(mentions(answer, REFUSAL), answer);
    });
  }
});
