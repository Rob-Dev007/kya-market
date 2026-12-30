import { describe, expect, it } from "vitest";
import { buildSku, isVariantAvailable, resolveVariants, variantMaxQuantity } from "./variants";

const images = [
  { color: "Negro", colorCode: "#000", image: "negro.png" },
  { color: "Azul", colorCode: "#00f", image: "azul.png" },
];

describe("resolveVariants", () => {
  it("usa las filas de ProductVariant cuando existen", () => {
    const variants = [{ id: "v1", sku: "p-NEGRO", color: "Negro", colorCode: "#000", image: "negro.png", stock: 3 }];
    expect(resolveVariants({ inStock: true, images, variants })).toEqual(variants);
  });

  it("deriva variantes de stock desconocido de un producto sin migrar disponible", () => {
    const result = resolveVariants({ inStock: true, images, variants: [] });
    expect(result).toHaveLength(2);
    expect(result.every((v) => v.id === null && v.sku === null && v.stock === null)).toBe(true);
  });

  it("deriva variantes sin stock de un producto sin migrar agotado", () => {
    expect(resolveVariants({ inStock: false, images }).map((v) => v.stock)).toEqual([0, 0]);
  });

  it("devuelve una lista vacía si no hay variantes ni imágenes", () => {
    expect(resolveVariants({ inStock: true, images: [] })).toEqual([]);
  });
});

describe("disponibilidad", () => {
  it("stock desconocido cuenta como disponible y sin límite propio", () => {
    expect(isVariantAvailable({ stock: null })).toBe(true);
    expect(variantMaxQuantity({ stock: null }, 99)).toBe(99);
  });

  it("limita la cantidad al stock real", () => {
    expect(isVariantAvailable({ stock: 0 })).toBe(false);
    expect(variantMaxQuantity({ stock: 2 }, 99)).toBe(2);
    expect(variantMaxQuantity({ stock: 500 }, 99)).toBe(99);
  });
});

describe("buildSku", () => {
  it("normaliza tildes, espacios y símbolos", () => {
    expect(buildSku("abc", "Azul Marino")).toBe("abc-AZUL-MARINO");
    expect(buildSku("abc", "Café / Crema")).toBe("abc-CAFE-CREMA");
    expect(buildSku("abc", "  rojo  ")).toBe("abc-ROJO");
  });

  it("usa VAR si el color no deja caracteres válidos", () => {
    expect(buildSku("abc", "★")).toBe("abc-VAR");
  });
});
