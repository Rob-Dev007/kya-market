import type { OrderLine } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { orderLines } from "./lines";

const line: OrderLine = {
  productId: "p1",
  variantId: "v1",
  sku: "p1-NEGRO",
  name: "Teléfono",
  brand: "Marca",
  category: "Phone",
  color: "Negro",
  colorCode: "#000",
  image: "negro.png",
  quantity: 2,
  unitPriceCents: 1999,
};

describe("orderLines", () => {
  it("devuelve el snapshot si existe", () => {
    expect(orderLines({ items: [line], products: [] })).toEqual([line]);
  });

  it("adapta las órdenes legacy con precios en dólares", () => {
    const legacy = {
      id: "p1",
      name: "Teléfono",
      description: "…",
      category: "Phone",
      brand: "Marca",
      selectedImg: { color: "Negro", colorCode: "#000", image: "negro.png" },
      quantity: 2,
      price: 19.99,
    };
    expect(orderLines({ items: [], products: [legacy] })).toEqual([{ ...line, variantId: null, sku: null }]);
  });
});
