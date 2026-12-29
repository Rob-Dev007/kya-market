import { describe, expect, it } from "vitest";
import { toCartProductInfo } from "./product-info";

const images = [
  { color: "Negro", colorCode: "#000", image: "negro.png" },
  { color: "Azul", colorCode: "#00f", image: "azul.png" },
];
const variant = (color: string, stock: number) => ({ id: `v-${color}`, sku: `p1-${color}`, color, colorCode: "#000", image: "x.png", stock });

describe("toCartProductInfo", () => {
  it("solo expone los colores con stock", () => {
    const info = toCartProductInfo({
      id: "p1",
      name: "Teléfono",
      price: 19.99,
      priceCents: 1999,
      inStock: true,
      images,
      variants: [variant("Negro", 0), variant("Azul", 4)],
    });
    expect(info).toEqual({ id: "p1", name: "Teléfono", priceCents: 1999, inStock: true, colors: ["Azul"] });
  });

  it("marca agotado si ninguna variante tiene stock", () => {
    const info = toCartProductInfo({
      id: "p1",
      name: "Teléfono",
      price: 19.99,
      priceCents: null,
      inStock: true,
      images,
      variants: [variant("Negro", 0)],
    });
    expect(info).toMatchObject({ inStock: false, colors: [], priceCents: 1999 });
  });

  it("producto sin migrar: usa images e inStock", () => {
    const info = toCartProductInfo({ id: "p1", name: "T", price: 1, priceCents: null, inStock: true, images, variants: [] });
    expect(info.colors).toEqual(["Negro", "Azul"]);
  });
});
