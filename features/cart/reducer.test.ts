import { describe, expect, it } from "vitest";
import { cartReducer, cartTotals, EMPTY_CART, MAX_QUANTITY, type CartState } from "./reducer";
import type { CartProduct } from "./types";

const item = (overrides: Partial<CartProduct> = {}): CartProduct => ({
  id: "p1",
  name: "Teléfono",
  description: "…",
  category: "Phone",
  brand: "Marca",
  selectedImg: { color: "Negro", colorCode: "#000", image: "negro.png" },
  quantity: 1,
  priceCents: 1999,
  ...overrides,
});

const withItems = (...items: CartProduct[]): CartState => ({ items, paymentIntent: null });

describe("cartReducer", () => {
  it("añade un producto y no lo duplica", () => {
    const once = cartReducer(EMPTY_CART, { type: "add", product: item() });
    expect(once.items).toHaveLength(1);
    expect(cartReducer(once, { type: "add", product: item() })).toBe(once);
  });

  it("acota la cantidad entre 1 y el máximo", () => {
    const low = cartReducer(withItems(item()), { type: "decrease", productId: "p1" });
    expect(low.items[0].quantity).toBe(1);

    const high = cartReducer(withItems(item({ quantity: MAX_QUANTITY })), { type: "increase", productId: "p1" });
    expect(high.items[0].quantity).toBe(MAX_QUANTITY);
  });

  it("no muta el estado recibido", () => {
    const state = Object.freeze(withItems(Object.freeze(item())));
    expect(() => cartReducer(state, { type: "increase", productId: "p1" })).not.toThrow();
    expect(state.items[0].quantity).toBe(1);
  });

  it("vacía el carrito sin perder el payment intent", () => {
    const state = { items: [item()], paymentIntent: "pi_1" };
    expect(cartReducer(state, { type: "clear" })).toEqual({ items: [], paymentIntent: "pi_1" });
  });

  describe("sync con el servidor", () => {
    const server = { id: "p1", name: "Teléfono", priceCents: 1999, inStock: true, colors: ["Negro"] };

    it("devuelve el mismo estado si nada cambió (evita renders)", () => {
      const state = withItems(item());
      expect(cartReducer(state, { type: "sync", products: [server] })).toBe(state);
    });

    it("actualiza precio y nombre", () => {
      const result = cartReducer(withItems(item()), {
        type: "sync",
        products: [{ ...server, priceCents: 2499, name: "Teléfono Pro" }],
      });
      expect(result.items[0]).toMatchObject({ priceCents: 2499, name: "Teléfono Pro" });
    });

    it.each([
      ["borrado", []],
      ["agotado", [{ ...server, inStock: false }]],
      ["sin el color elegido", [{ ...server, colors: ["Azul"] }]],
    ])("quita el producto %s", (_, products) => {
      expect(cartReducer(withItems(item()), { type: "sync", products }).items).toEqual([]);
    });
  });
});

describe("cartTotals", () => {
  it("suma cantidades e importes en centavos", () => {
    expect(cartTotals([item({ quantity: 2 }), item({ id: "p2", priceCents: 1, quantity: 3 })])).toEqual({
      qty: 5,
      amount: 2 * 1999 + 3,
    });
  });
});
