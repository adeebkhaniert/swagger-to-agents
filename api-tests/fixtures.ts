// Fixtures: things Playwright prepares before each test and cleans up after it.
// A test that asks for "petApi" gets a ready-made PetApi; its pets are deleted afterwards.
import { test as base, expect, type APIResponse } from "@playwright/test";
import { PetApi } from "./pet-api.ts";

export const test = base.extend<{ petApi: PetApi }>({
  petApi: async ({ request }, use) => {
    const petApi = new PetApi(request);
    await use(petApi);                                 // the test runs here
    for (const id of petApi.created) await petApi.remove(id);
  },
});

export { expect };

// The card lists two error codes for a bad pet, 400 "Invalid input" and 422 "Validation exception",
// and doesn't say which is for which mistake. So we accept either, with a clear message.
export function expectRejected(response: APIResponse) {
  const status = response.status();
  expect([400, 422].includes(status), `expected 400 or 422, but got ${status}`).toBe(true);
}
