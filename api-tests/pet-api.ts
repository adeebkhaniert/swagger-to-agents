// The only file that knows the Petstore's addresses. Tests call these functions, not URLs.
import type { APIRequestContext } from "@playwright/test";

export type Pet = { id: number; name?: string; photoUrls?: string[]; status?: string };

export class PetApi {
  created: number[] = [];   // every pet we add, so we can delete them after the test

  constructor(private request: APIRequestContext) {}

  add(pet: Pet) {
    this.created.push(pet.id);
    return this.request.post("pet", { data: pet });
  }
  get(id: number | string) {
    return this.request.get(`pet/${id}`);
  }
  update(pet: Pet) {
    return this.request.put("pet", { data: pet });
  }
  remove(id: number) {
    return this.request.delete(`pet/${id}`);
  }
  findByStatus(status: string) {
    return this.request.get("pet/findByStatus", { params: { status } });
  }
}
