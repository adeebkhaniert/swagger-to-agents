import { test, expect } from "./fixtures.ts";
import { newPet, randomId } from "./test-data.ts";
import type { APIRequestContext } from "@playwright/test";

// Helper for the new endpoints
async function findByTags(request: APIRequestContext, tags: string[]) {
  return await request.get("pet/findByTags", { params: { tags: tags.join(",") } });
}

async function updateWithForm(request: APIRequestContext, petId: number, params: { name?: string, status?: string }) {
  return await request.post(`pet/${petId}`, { params });
}

async function uploadImage(request: APIRequestContext, petId: number, fileContent?: Buffer, metadata?: string) {
  const params = new URLSearchParams();
  if (metadata) params.append("additionalMetadata", metadata);
  
  const options: any = { params };
  if (fileContent) {
    options.data = fileContent;
    options.headers = { 'Content-Type': 'application/octet-stream' };
  }
  
  return await request.post(`pet/${petId}/uploadImage`, options);
}

test.describe("Additional pet endpoints", () => {
  test("find by tags - success", async ({ petApi, request }) => {
    const pet = newPet({ tags: [{ id: 1, name: "tag1" }] });
    await petApi.add(pet);

    const response = await findByTags(request, ["tag1"]);
    expect(response.status()).toBe(200);
    const pets = await response.json();
    expect(pets.map((p: { id: number }) => p.id)).toContain(pet.id);
  });

  test("find by tags - two tags, separated by a comma", async ({ petApi, request }) => {
    test.fail(true, "Known API bug 9 in bugs.md: two tags separated by a comma find nothing");
    const first = newPet({ tags: [{ id: 1, name: "tag1" }] });
    const second = newPet({ tags: [{ id: 2, name: "tag2" }] });
    await petApi.add(first);
    await petApi.add(second);

    const response = await findByTags(request, ["tag1", "tag2"]);   // the card: "Multiple tags can be provided with comma separated strings"
    expect(response.status()).toBe(200);
    const ids = (await response.json()).map((p: { id: number }) => p.id);
    expect(ids).toContain(first.id);
    expect(ids).toContain(second.id);
  });

  test("find by tags - error", async ({ request }) => {
    const response = await findByTags(request, []); // Missing tags parameter
    expect(response.status()).toBe(400);
  });

  test("update pet with form data - name only", async ({ petApi, request }) => {
    test.fail(true, "Known API bug 7 in bugs.md: POST /pet/{petId} with name parameter wipes out status");
    const pet = newPet({ name: "Rex", status: "available" });
    await petApi.add(pet);

    const response = await updateWithForm(request, pet.id, { name: "Bobby" });
    expect(response.status()).toBe(200);

    const updated = await (await petApi.get(pet.id)).json();
    expect(updated.name).toBe("Bobby");
    expect(updated.status).toBe("available");
  });

  test("update pet with form data - status only", async ({ petApi, request }) => {
    test.fail(true, "Known API bug 6 in bugs.md: POST /pet/{petId} fails to update only status");
    const pet = newPet({ name: "Rex", status: "available" });
    await petApi.add(pet);

    const response = await updateWithForm(request, pet.id, { status: "sold" });
    expect(response.status()).toBe(200);

    const updated = await (await petApi.get(pet.id)).json();
    expect(updated.name).toBe("Rex");
    expect(updated.status).toBe("sold");
  });

  test("upload image - success", async ({ petApi, request }) => {
    test.fail(true, "Known API bug 8 in bugs.md: POST /pet/{petId}/uploadImage returns the pet object, not a status code/type/message");
    const pet = newPet();
    await petApi.add(pet);
    
    const response = await uploadImage(request, pet.id, Buffer.from("dummy image content"), "metadata");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toHaveProperty("code");
    expect(body).toHaveProperty("type");
    expect(body).toHaveProperty("message");
  });

  test("upload image - error (no file)", async ({ petApi, request }) => {
    const pet = newPet();
    await petApi.add(pet);

    const response = await uploadImage(request, pet.id, undefined, "metadata");
    expect(response.status()).toBe(400);
  });

  test("upload image - error (not found)", async ({ request }) => {
    const response = await uploadImage(request, randomId(), Buffer.from("dummy image content"));
    expect(response.status()).toBe(404);
  });
});
