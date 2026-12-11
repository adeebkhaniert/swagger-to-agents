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

  getOrder(id: number | string) {
    return this.request.get(`store/order/${id}`);
  }

  deleteOrder(id: number) {
    return this.request.delete(`store/order/${id}`);
  }
}

export function newOrder(changes: Partial<Order> = {}): Order {
  return {
    id: Math.floor(Math.random() * 999) + 1,
    petId: 1,
    quantity: 1,
    shipDate: new Date().toISOString(),
    status: "placed",
    complete: true,
    ...changes,
  };
}
