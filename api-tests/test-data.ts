// Test data. The Petstore is shared by everyone, so every test makes its own pet, random ID:
// no clashes with other people, and no clashes between our own tests running at the same time.
import type { Pet } from "./pet-api.ts";

export function randomId(): number {
  return 1_000_000_000 + Math.floor(Math.random() * 9_000_000_000);   // a random 10-digit number
}

// A valid pet. Pass changes to make the pet you need, e.g. newPet({ status: "sold" }).
// A field set to undefined is left out completely, e.g. newPet({ name: undefined }) has no name.
export function newPet(changes: Partial<Pet> = {}): Pet {
  return {
    id: randomId(),
    name: "Rex",
    photoUrls: ["https://example.com/rex.jpg"],
    status: "available",
    ...changes,
  };
}
