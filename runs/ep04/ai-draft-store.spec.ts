import { test as base, expect } from "./fixtures.ts";
import { StoreApi, newOrder, randomId } from "./store-api.ts";

const test = base.extend<{ storeApi: StoreApi }>({
  storeApi: async ({ request }, use) => {
    const storeApi = new StoreApi(request);
    await use(storeApi);
    for (const id of storeApi.created) {
      await storeApi.deleteOrder(id);
    }
  },
});

test.describe("Store API", () => {
  test("inventory can be retrieved", async ({ storeApi }) => {
    const response = await storeApi.getInventory();
    expect(response.status()).toBe(200);
  });

  test("a new order can be placed and retrieved", async ({ storeApi }) => {
    const order = newOrder({ id: 2 });
    expect((await storeApi.placeOrder(order)).status()).toBe(200);

    const response = await storeApi.getOrder(order.id!);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: order.id });
  });

  test("an order can be deleted", async ({ storeApi }) => {
    const order = newOrder({ id: 3 });
    await storeApi.placeOrder(order);

    expect((await storeApi.deleteOrder(order.id!)).status()).toBe(200);
    expect((await storeApi.getOrder(order.id!)).status()).toBe(404);
  });

  test("fetching a non-existent order returns 404", async ({ storeApi }) => {
    expect((await storeApi.getOrder(999)).status()).toBe(404);
  });

  test("deleting an order with an invalid ID returns 400", async ({ storeApi }) => {
    expect((await storeApi.deleteOrder("invalid")).status()).toBe(400);
  });

  test("placing an order with invalid data returns 400 or 422", async ({ storeApi }) => {
    const response = await storeApi.placeOrder({ status: "invalid-status" } as any);
    expect([400, 422]).toContain(response.status());
  });
});
