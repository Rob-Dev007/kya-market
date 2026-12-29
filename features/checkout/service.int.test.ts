import { describe, expect, it } from "vitest";
import { createProduct } from "@/test/integration/factories";
import { buildOrderLines, CheckoutError } from "./service";

const item = (id: string, color: string, quantity: number) => ({ id, quantity, selectedImg: { color } });

describe("buildOrderLines", () => {
  it("toma precio, nombre e imagen de la base de datos, no del cliente", async () => {
    const product = await createProduct({ priceCents: 2500, stock: { Negro: 5 } });
    const variant = product.variants[0];

    const { orderItems, amount, lines } = await buildOrderLines([item(product.id, "Negro", 2)]);

    expect(amount).toBe(5000);
    expect(orderItems).toEqual([
      expect.objectContaining({ productId: product.id, variantId: variant.id, sku: variant.sku, unitPriceCents: 2500, quantity: 2 }),
    ]);
    expect(lines[0]).toMatchObject({ id: product.id, price: 25, quantity: 2 });
  });

  it("acepta productos sin migrar (stock desconocido)", async () => {
    const product = await createProduct({ legacyColors: ["Negro"] });
    const { orderItems } = await buildOrderLines([item(product.id, "Negro", 3)]);
    expect(orderItems[0]).toMatchObject({ variantId: null, sku: null, quantity: 3 });
  });

  it.each([
    ["el producto no existe", async () => [item("65f000000000000000000000", "Negro", 1)], /ya no existe/],
    ["el color no existe", async () => [item((await createProduct({ stock: { Negro: 5 } })).id, "Rojo", 1)], /no está disponible/],
    ["la variante está agotada", async () => [item((await createProduct({ stock: { Negro: 0, Azul: 1 } })).id, "Negro", 1)], /agotado/],
    ["se pide más que el stock", async () => [item((await createProduct({ stock: { Negro: 2 } })).id, "Negro", 3)], /Solo quedan 2/],
  ])("rechaza el carrito si %s", async (_, items, message) => {
    const promise = buildOrderLines(await items());
    await expect(promise).rejects.toBeInstanceOf(CheckoutError);
    await expect(promise).rejects.toThrow(message);
  });

  it("no deja esquivar el stock repitiendo la misma línea", async () => {
    const product = await createProduct({ stock: { Negro: 3 } });
    await expect(buildOrderLines([item(product.id, "Negro", 2), item(product.id, "Negro", 2)])).rejects.toThrow(/Solo quedan 3/);
  });
});
