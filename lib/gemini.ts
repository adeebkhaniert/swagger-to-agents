// A small helper for talking to Google's Gemini AI over the internet.
// It needs your free API key in the .env file:  GEMINI_API_KEY=your-key-here

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) throw new Error("Missing GEMINI_API_KEY. Add it to your .env file.");

// Turn pieces of text into lists of numbers ("embeddings") that capture their meaning.
// task: "RETRIEVAL_DOCUMENT" for our cards, "RETRIEVAL_QUERY" for a question.
export async function embed(texts: string[], task: string): Promise<number[][]> {
  const res = await fetch(`${API}/gemini-embedding-001:batchEmbedContents`, {
    method: "POST",
    headers: { "x-goog-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      requests: texts.map((text) => ({
        model: "models/gemini-embedding-001",
        content: { parts: [{ text }] },
        taskType: task,
        outputDimensionality: 768,
      })),
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message ?? "Embedding request failed");
  return data.embeddings.map((e: { values: number[] }) => e.values);
}

// Ask the AI a question and get its text answer back.
// Free AI servers are sometimes busy (error 503), so we wait a little and try again, up to 4 times.
export async function ask(prompt: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}/gemini-3.1-flash-lite:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0 },
      }),
    });
    const data = await res.json();
    if (res.ok) return data.candidates[0].content.parts.map((p: { text?: string }) => p.text ?? "").join("");
    if (res.status !== 503 || attempt === 4) throw new Error(data.error?.message ?? "Question request failed");
    console.log(`(AI server busy, trying again in ${attempt * 10} seconds...)`);
    await new Promise((wait) => setTimeout(wait, attempt * 10_000));
  }
}

// Step 10: let the AI use tools. We send the whole conversation so far ("contents") and the tools it may use.
// The reply is either text, or a request to call one of our tools ("functionCall"), or both.
// We return the AI's reply exactly as it came, because Gemini needs it back unchanged in the next request.
export async function chatWithTools(system: string, contents: object[], tools: object[]) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}/gemini-3.1-flash-lite:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, tools: [{ functionDeclarations: tools }] }),
    });
    const data = await res.json();
    if (res.ok) return data.candidates[0].content;
    if (![429, 503].includes(res.status) || attempt === 4) throw new Error(data.error?.message ?? "Request failed");
    console.log(`(AI server busy, trying again in ${attempt * 15} seconds...)`);
    await new Promise((wait) => setTimeout(wait, attempt * 15_000));
  }
}
