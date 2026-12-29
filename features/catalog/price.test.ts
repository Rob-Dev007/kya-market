import { describe, expect, it } from "vitest";
import { productPriceCents } from "./price";

describe("productPriceCents", () => {
  it("prefiere priceCents", () => {
    expect(productPriceCents({ priceCents: 1999, price: 99 })).toBe(1999);
  });

  it("convierte el precio legacy si falta priceCents", () => {
    expect(productPriceCents({ priceCents: null, price: 19.99 })).toBe(1999);
  });

  it("respeta un priceCents de 0 (no lo trata como ausente)", () => {
    expect(productPriceCents({ priceCents: 0, price: 10 })).toBe(0);
  });
});
