import { describe, expect, it } from "vitest";
import prisma from "@/server/db";
import { createPendingOrder, createProduct, createUser, lineFor, variantStock } from "@/test/integration/factories";
import { fulfillPaidOrder, markOrderRefunded } from "./fulfillment";

describe("fulfillPaidOrder", () => {
  it("marca la orden como pagada, guarda la dirección y descuenta el stock", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: { Negro: 5, Azul: 2 } });
    const order = await createPendingOrder(user.id, [lineFor(product, "Negro", 2)]);
    const address = { city: "Quito", country: "EC", state: "P", line1: "Av. 1", postal_code: "170150" };

    expect(await fulfillPaidOrder(order.id, address)).toEqual({ status: "paid" });

    const saved = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(saved.status).toBe("PAID");
    expect(saved.address).toMatchObject(address);
    expect(await variantStock(product.id, "Negro")).toBe(3);
    expect(await variantStock(product.id, "Azul")).toBe(2);
  });

  it("es idempotente: un segundo aviso de pago no descuenta otra vez", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: { Negro: 5 } });
    const order = await createPendingOrder(user.id, [lineFor(product, "Negro", 2)]);

    await fulfillPaidOrder(order.id);
    expect(await fulfillPaidOrder(order.id)).toEqual({ status: "already-processed" });
    expect(await variantStock(product.id, "Negro")).toBe(3);
  });

  it("suma las líneas repetidas de la misma variante antes de comprobar el stock", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: { Negro: 3 } });
    const order = await createPendingOrder(user.id, [lineFor(product, "Negro", 2), lineFor(product, "Negro", 2)]);

    expect(await fulfillPaidOrder(order.id)).toMatchObject({ status: "out-of-stock" });
    expect(await variantStock(product.id, "Negro")).toBe(3);
  });

  it("sin stock suficiente revierte todo y deja la orden PENDING", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: { Negro: 5, Azul: 1 } });
    const order = await createPendingOrder(user.id, [lineFor(product, "Negro", 2), lineFor(product, "Azul", 2)]);

    const result = await fulfillPaidOrder(order.id);

    expect(result).toEqual({ status: "out-of-stock", skus: [product.variants.find((v) => v.color === "Azul")!.sku] });
    expect(await variantStock(product.id, "Negro")).toBe(5); // rollback del descuento ya hecho
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING");
  });

  it("sincroniza Product.inStock al vender la última unidad", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: { Negro: 1 } });
    const order = await createPendingOrder(user.id, [lineFor(product, "Negro", 1)]);

    await fulfillPaidOrder(order.id);

    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).inStock).toBe(false);
  });

  it("las líneas de productos sin migrar no descuentan stock", async () => {
    const user = await createUser();
    const product = await createProduct({ legacyColors: ["Negro"] });
    const order = await createPendingOrder(user.id, [lineFor(product, "Negro", 1)]);

    expect(await fulfillPaidOrder(order.id)).toEqual({ status: "paid" });
  });

  it("con pagos simultáneos nunca vende más unidades de las que hay", async () => {
    const product = await createProduct({ stock: { Negro: 3 } });
    const orders = await Promise.all(
      Array.from({ length: 8 }, async () => createPendingOrder((await createUser()).id, [lineFor(product, "Negro", 1)]))
    );

    const results = await Promise.all(orders.map((order) => fulfillPaidOrder(order.id)));

    expect(results.filter((r) => r.status === "paid")).toHaveLength(3);
    expect(results.filter((r) => r.status === "out-of-stock")).toHaveLength(5);
    expect(await variantStock(product.id, "Negro")).toBe(0);
  });
});

describe("markOrderRefunded", () => {
  it("solo pasa a REFUNDED una orden que sigue PENDING", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: { Negro: 5 } });
    const pending = await createPendingOrder(user.id, [lineFor(product, "Negro", 1)]);
    const paid = await createPendingOrder(user.id, [lineFor(product, "Negro", 1)]);
    await fulfillPaidOrder(paid.id);

    await markOrderRefunded(pending.id);
    await markOrderRefunded(paid.id);

    expect((await prisma.order.findUniqueOrThrow({ where: { id: pending.id } })).status).toBe("REFUNDED");
    expect((await prisma.order.findUniqueOrThrow({ where: { id: paid.id } })).status).toBe("PAID");
  });
});
