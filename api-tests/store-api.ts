// Written by the AI (src/09-write-tests.ts), then reviewed and fixed by us.
// The only file that knows the store's addresses.
import type { APIRequestContext } from "@playwright/test";

export type Order = {
  id?: number;
  petId?: number;
  quantity?: number;
  shipDate?: string;
  status?: string;   // a plain string, so a test can also send a wrong status
  complete?: boolean;
};

export class StoreApi {
  created: number[] = [];

  constructor(private request: APIRequestContext) {}

  getInventory() {
    return this.request.get("store/inventory");
  }

  placeOrder(order: Order) {
    if (order.id) this.created.push(order.id);
    return this.request.post("store/order", { data: order });
  }

  getOrder(orderId: number | string) {
    return this.request.get(`store/order/${orderId}`);
  }

  deleteOrder(orderId: number | string) {
    return this.request.delete(`store/order/${orderId}`);
  }
}

// The cards say: GET works for IDs up to 5 or above 10, DELETE for IDs below 1000.
// Orders 1 to 3 already exist on the shared server, so we stay away from them: 11 to 999.
export function randomOrderId(): number {
  return 11 + Math.floor(Math.random() * 989);
}

export function newOrder(changes: Partial<Order> = {}): Order {
  return {
    id: randomOrderId(),
    petId: 1,
    quantity: 1,
    shipDate: new Date().toISOString(),
    status: "placed",
    complete: true,
    ...changes,
  };
}
