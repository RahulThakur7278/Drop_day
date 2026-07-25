import { Product, Hold, Order } from "./db";

// API Boundary Client Service
// All components interact with server data through this boundary
export const apiService = {
  /**
   * Fetches the lists of all drops (live, upcoming, sold out)
   */
  async fetchProducts(): Promise<Product[]> {
    const res = await fetch("/api/products", {
      cache: "no-store",
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to fetch products");
    }
    const data = await res.json();
    return data.products;
  },

  /**
   * Fetches current holds for a user session
   */
  async fetchCart(sessionId: string): Promise<Hold[]> {
    const res = await fetch("/api/cart", {
      headers: {
        "x-session-id": sessionId,
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to fetch cart holds");
    }
    const data = await res.json();
    return data.holds;
  },

  /**
   * Requests a temporary hold on stock for 60 seconds
   */
  async holdProduct(productId: string, quantity: number, sessionId: string): Promise<Hold> {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-session-id": sessionId,
      },
      body: JSON.stringify({ productId, quantity }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to reserve item stock");
    }
    const data = await res.json();
    return data.hold;
  },

  /**
   * Releases an active hold manually, returning stock to public pool
   */
  async releaseHold(holdId: string, sessionId: string): Promise<void> {
    const res = await fetch(`/api/cart?holdId=${holdId}`, {
      method: "DELETE",
      headers: {
        "x-session-id": sessionId,
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to release stock hold");
    }
  },

  /**
   * Performs checkout for all currently held items
   */
  async checkout(sessionId: string): Promise<Order> {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "x-session-id": sessionId,
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Checkout failed");
    }
    const data = await res.json();
    return data.order;
  },
};
