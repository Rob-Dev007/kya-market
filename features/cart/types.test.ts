import { describe, expect, it } from "vitest";
import { isCartProduct, upgradeLegacyCartItem } from "./types";

const valid = {
  id: "p1",
  name: "Teléfono",
  description: "…",
  category: "Phone",
  brand: "Marca",
  selectedImg: { color: "Negro", colorCode: "#000", image: "negro.png" },
  quantity: 1,
  priceCents: 1999,
};

describe("isCartProduct", () => {
  it("acepta una línea válida", () => {
    expect(isCartProduct(valid)).toBe(true);
  });

  it.each([
    ["null", null],
    ["sin id", { ...valid, id: "" }],
    ["cantidad 0", { ...valid, quantity: 0 }],
    ["cantidad 100", { ...valid, quantity: 100 }],
    ["cantidad decimal", { ...valid, quantity: 1.5 }],
    ["precio negativo", { ...valid, priceCents: -1 }],
    ["precio decimal", { ...valid, priceCents: 19.99 }],
    ["sin imagen", { ...valid, selectedImg: { color: "Negro", colorCode: "#000" } }],
  ])("rechaza %s", (_, value) => {
    expect(isCartProduct(value)).toBe(false);
  });
});

describe("upgradeLegacyCartItem", () => {
  it("convierte el precio en dólares a centavos", () => {
    const { priceCents, ...rest } = valid;
    const upgraded = upgradeLegacyCartItem({ ...rest, price: 19.99 });
    expect(upgraded).toEqual({ ...rest, priceCents });
    expect(isCartProduct(upgraded)).toBe(true);
  });

  it("no toca líneas ya migradas ni valores raros", () => {
    expect(upgradeLegacyCartItem(valid)).toBe(valid);
    const negative = { ...valid, priceCents: undefined, price: -5 };
    expect(upgradeLegacyCartItem(negative)).toBe(negative);
    expect(upgradeLegacyCartItem("x")).toBe("x");
  });
});
