import { describe, expect, it } from "vitest";
import prisma from "@/server/db";
import { createProduct, variantStock } from "@/test/integration/factories";
import { setVariantStockIfUnchanged } from "./stock";

describe("setVariantStockIfUnchanged", () => {
  it("actualiza el stock si no cambió y sincroniza inStock", async () => {
    const product = await createProduct({ stock: { Negro: 0 } });
    const variant = product.variants[0];

    expect(await setVariantStockIfUnchanged(variant.id, 7, 0)).toEqual({ status: "updated" });
    expect(await variantStock(product.id, "Negro")).toBe(7);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).inStock).toBe(true);
  });

  it("no pisa una venta ocurrida mientras el admin editaba", async () => {
    const product = await createProduct({ stock: { Negro: 10 } });
    const variant = product.variants[0];
    // Se vende 1 unidad después de que el admin cargara el formulario (vio 10).
    await prisma.productVariant.update({ where: { id: variant.id }, data: { stock: { decrement: 1 } } });

    expect(await setVariantStockIfUnchanged(variant.id, 15, 10)).toEqual({ status: "conflict", currentStock: 9 });
    expect(await variantStock(product.id, "Negro")).toBe(9);
  });

  it("informa si la variante no existe", async () => {
    expect(await setVariantStockIfUnchanged("65f000000000000000000000", 1, 0)).toEqual({ status: "not-found" });
  });
});
