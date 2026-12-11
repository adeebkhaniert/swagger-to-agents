// Tests for /pet. Ideas came from src/07-test-ideas.ts: we kept the good ones, fixed the rest.
import { test, expect, expectRejected } from "./fixtures.ts";
import { newPet, randomId } from "./test-data.ts";

test.describe("Adding and reading pets", () => {
  test("a new pet can be read back", async ({ petApi }) => {
    const pet = newPet();
    expect((await petApi.add(pet)).status()).toBe(200);

    const response = await petApi.get(pet.id);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: pet.id, name: "Rex", status: "available" });
  });

  test("a pet's status can be changed", async ({ petApi }) => {
    const pet = newPet();
    await petApi.add(pet);

    const response = await petApi.update({ ...pet, status: "sold" });
    expect(response.status()).toBe(200);
    expect((await (await petApi.get(pet.id)).json()).status).toBe("sold");
  });

  test("a deleted pet is gone", async ({ petApi }) => {
    const pet = newPet();
    await petApi.add(pet);

    expect((await petApi.remove(pet.id)).status()).toBe(200);
    expect((await petApi.get(pet.id)).status()).toBe(404);
  });

  test("find by status includes our pet", async ({ petApi }) => {
    const pet = newPet({ status: "pending" });
    await petApi.add(pet);

    const response = await petApi.findByStatus("pending");
    expect(response.status()).toBe(200);
    const ids = (await response.json()).map((p: { id: number }) => p.id);
    expect(ids).toContain(pet.id);
  });
});

test.describe("Errors the Swagger file documents", () => {
  test("an ID that doesn't exist gives 404", async ({ petApi }) => {
    expect((await petApi.get(randomId())).status()).toBe(404);
  });

  test("an ID that isn't a number gives 400", async ({ petApi }) => {
    expect((await petApi.get("abc")).status()).toBe(400);
  });

  test("an unknown status in the search gives 400", async ({ petApi }) => {
    expect((await petApi.findByStatus("flying")).status()).toBe(400);
  });

  test("a pet without a name is rejected", async ({ petApi }) => {
    test.fail(true, "Known API bug 1 in bugs.md: the API accepts a pet without a name");
    expectRejected(await petApi.add(newPet({ name: undefined })));
  });

  test("a status outside the allowed list is rejected", async ({ petApi }) => {
    test.fail(true, "Known API bug 2 in bugs.md: the API accepts any status");
    expectRejected(await petApi.add(newPet({ status: "flying" })));
  });
});
