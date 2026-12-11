import type { APIRequestContext } from "@playwright/test";

export type Order = {
  id?: number;
  petId?: number;
  quantity?: number;
  shipDate?: string;
  status?: "placed" | "approved" | "delivered";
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

export function randomId(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function newOrder(changes: Partial<Order> = {}): Order {
  return {
    id: randomId(1, 5),
    petId: 1,
    quantity: 1,
    shipDate: new Date().toISOString(),
    status: "placed",
    complete: true,
    ...changes,
  };
}
