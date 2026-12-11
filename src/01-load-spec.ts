// Step 1: load the Swagger (OpenAPI) file and list every endpoint
const SPEC_URL = "https://petstore3.swagger.io/api/v3/openapi.json";

const spec = await (await fetch(SPEC_URL)).json();

const endpoints = Object.entries(spec.paths).flatMap(([path, methods]) =>
  Object.keys(methods as object).map((method) => `${method.toUpperCase()} ${path}`)
);

console.log(`${spec.info.title} — ${endpoints.length} endpoints`);
console.log(endpoints.slice(0, 6).join("\n"));
