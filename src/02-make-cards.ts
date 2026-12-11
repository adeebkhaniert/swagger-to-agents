// Step 2: turn every endpoint in the Swagger file into a small, readable "card" of text.
import { writeFileSync } from "node:fs";

const SPEC_URL = "https://petstore3.swagger.io/api/v3/openapi.json";
const spec = await (await fetch(SPEC_URL)).json();

// Swagger reuses shapes through links like "#/components/schemas/Pet". This follows the link.
function resolve(schema: any): any {
  if (schema?.$ref) return spec.components.schemas[schema.$ref.split("/").pop()];
  return schema;
}

// Describe the fields of a JSON body, one line per field.
function fields(schema: any): string[] {
  const s = resolve(schema);
  const required: string[] = s?.required ?? [];
  return Object.entries(s?.properties ?? {}).map(([name, raw]) => {
    const p = resolve(raw);
    let type = p.type ?? "object";
    if (p.type === "array") type = `list of ${resolve(p.items).type ?? "objects"}`;
    const allowed = p.enum ? `, one of: ${p.enum.join(", ")}` : "";
    return `  - ${name} (${type}, ${required.includes(name) ? "required" : "optional"}${allowed})`;
  });
}

const cards = [];
for (const [path, methods] of Object.entries<any>(spec.paths)) {
  for (const [method, op] of Object.entries<any>(methods)) {
    const lines = [`${method.toUpperCase()} ${path}`, `Summary: ${op.summary ?? ""}`];
    if (op.description && op.description !== op.summary) lines.push(`Description: ${op.description}`);

    for (const p of op.parameters ?? []) {
      const allowed = p.schema?.enum ? ` (one of: ${p.schema.enum.join(", ")})` : "";   // added in episode 2
      lines.push(`Parameter: ${p.name} (in ${p.in}, ${p.required ? "required" : "optional"}) ${p.description ?? ""}${allowed}`);
    }
    const body = op.requestBody?.content?.["application/json"]?.schema;
    if (body) lines.push("Request body (JSON):", ...fields(body));
    else if (op.requestBody) {                                    // added in episode 5: a body that isn't JSON, like a file
      const [type, content]: [string, any] = Object.entries<any>(op.requestBody.content)[0];
      lines.push(`Request body: ${type}${content.schema?.format === "binary" ? " (the raw bytes of a file)" : ""}`);
    }

    for (const [code, r] of Object.entries<any>(op.responses ?? {})) {
      lines.push(`Response ${code}: ${r.description}`);
    }
    // Added in episode 2: what a successful call sends back
    const result = op.responses?.["200"]?.content?.["application/json"]?.schema;
    if (result?.type === "array") lines.push("Response 200 body (JSON): a list, each item with:", ...fields(result.items));
    else if (resolve(result)?.properties) lines.push("Response 200 body (JSON):", ...fields(result));
    cards.push({ id: cards.length + 1, endpoint: `${method.toUpperCase()} ${path}`, text: lines.join("\n") });
  }
}

writeFileSync("data/cards.json", JSON.stringify(cards, null, 2));
console.log(`Made ${cards.length} cards. Here is card 2:\n`);
console.log(cards[1].text);
