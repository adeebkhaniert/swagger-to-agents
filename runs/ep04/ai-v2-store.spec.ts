import { test as base, expect, type APIResponse } from "@playwright/test";
import { StoreApi, newOrder } from "./store-api.ts";

export const test = base.extend<{ storeApi: StoreApi }>({
  storeApi: async ({ request }, use) => {
    const storeApi = new StoreApi(request);
    await use(storeApi);
    for (const id of storeApi.created) {
      await storeApi.deleteOrder(id);
    }
  },
});

export function expectRejected(response: APIResponse) {
  const status = response.status();
  expect([400, 422].includes(status), `expected 400 or 422, but got ${status}`).toBe(true);
}

test.describe("Store API", () => {
  test("inventory can be retrieved", async ({ storeApi }) => {
    const response = await storeApi.getInventory();
    expect(response.status()).toBe(200);
  });

  test("an order can be placed and retrieved", async ({ storeApi }) => {
    const order = newOrder();
    expect((await storeApi.placeOrder(order)).status()).toBe(200);

    const response = await storeApi.getOrder(order.id!);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: order.id });
  });

  test("an order can be deleted", async ({ storeApi }) => {
    const order = newOrder();
    await storeApi.placeOrder(order);

    expect((await storeApi.deleteOrder(order.id!)).status()).toBe(200);
    expect((await storeApi.getOrder(order.id!)).status()).toBe(404);
  });

  test("invalid order ID returns 400", async ({ storeApi }) => {
    expect((await storeApi.getOrder("invalid")).status()).toBe(400);
  });

  test("non-existent order returns 404", async ({ storeApi }) => {
    expect((await storeApi.getOrder(9999)).status()).toBe(404);
  });

  test("invalid input for order creation is rejected", async ({ storeApi }) => {
    expectRejected(await storeApi.placeOrder({ id: "not-an-integer" as any }));
  });

  test("deleting an order with invalid ID returns 400", async ({ storeApi }) => {
    expect((await storeApi.deleteOrder("abc" as any)).status()).toBe(400);
  });
});
