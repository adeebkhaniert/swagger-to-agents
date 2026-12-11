// Tests for /store. Written by the AI (src/09-write-tests.ts), then reviewed and fixed by us.
import { test as base, expect, expectRejected } from "./fixtures.ts";
import { StoreApi, newOrder, randomOrderId } from "./store-api.ts";

const test = base.extend<{ storeApi: StoreApi }>({
  storeApi: async ({ request }, use) => {
    const storeApi = new StoreApi(request);
    await use(storeApi);
    for (const id of storeApi.created) {
      await storeApi.deleteOrder(id);
    }
  },
});

test.describe("Placing and reading orders", () => {
  test("a new order can be placed and read back", async ({ storeApi }) => {
    const order = newOrder();
    expect((await storeApi.placeOrder(order)).status()).toBe(200);

    const response = await storeApi.getOrder(order.id!);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: order.id, quantity: 1, status: "placed" });
  });

  test("a deleted order is gone", async ({ storeApi }) => {
    const order = newOrder();
    await storeApi.placeOrder(order);

    expect((await storeApi.deleteOrder(order.id!)).status()).toBe(200);
    expect((await storeApi.getOrder(order.id!)).status()).toBe(404);
  });

  test("the inventory is a list of statuses and numbers", async ({ storeApi }) => {
    const response = await storeApi.getInventory();
    expect(response.status()).toBe(200);
    for (const count of Object.values(await response.json())) expect(typeof count).toBe("number");
  });

  test("an order without a status doesn't break the inventory", async ({ storeApi }) => {
    test.fail(true, "Known API bug 3 in bugs.md: one order without a status breaks the inventory");
    await storeApi.placeOrder(newOrder({ status: undefined }));
    expect((await storeApi.getInventory()).status()).toBe(200);
  });
});

test.describe("Errors the Swagger file documents", () => {
  test("an order ID that doesn't exist gives 404", async ({ storeApi }) => {
    expect((await storeApi.getOrder(randomOrderId())).status()).toBe(404);
  });

  test("an order ID that isn't a number gives 400", async ({ storeApi }) => {
    expect((await storeApi.getOrder("abc")).status()).toBe(400);
  });

  test("deleting with an ID that isn't a number gives 400", async ({ storeApi }) => {
    expect((await storeApi.deleteOrder("abc")).status()).toBe(400);
  });

  test("deleting an order that doesn't exist gives 404", async ({ storeApi }) => {
    test.fail(true, "Known API bug 4 in bugs.md: deleting a missing order gives 200");
    expect((await storeApi.deleteOrder(randomOrderId())).status()).toBe(404);
  });

  test("a status outside the allowed list is rejected", async ({ storeApi }) => {
    test.fail(true, "Known API bug 5 in bugs.md: the API accepts any order status");
    expectRejected(await storeApi.placeOrder(newOrder({ status: "shipped" })));
  });
});
