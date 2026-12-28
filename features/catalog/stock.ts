import "server-only";
import type { Prisma } from "@prisma/client";
import prisma from "@/server/db";

/**
 * Mantiene el campo legacy Product.inStock igual a "alguna variante tiene
 * stock". Llamar dentro de la misma transacción que cambia el stock.
 */
export async function syncProductInStock(tx: Prisma.TransactionClient, productIds: Iterable<string>) {
  for (const productId of new Set(productIds)) {
    const available = await tx.productVariant.count({ where: { productId, stock: { gt: 0 } } });
    await tx.product.update({ where: { id: productId }, data: { inStock: available > 0 } });
  }
}

export type SetStockResult =
  | { status: "updated" }
  | { status: "not-found" }
  | { status: "conflict"; currentStock: number };

/**
 * Fija el stock de una variante con control optimista: solo escribe si el
 * stock sigue siendo `expectedStock`. Sin esto, una venta confirmada
 * mientras el admin editaba se perdía (veía 10, se vendía 1, guardaba
 * 15 pensando en +5 y quedaba 15 en lugar de 14).
 */
export async function setVariantStockIfUnchanged(
  variantId: string,
  stock: number,
  expectedStock: number
): Promise<SetStockResult> {
  return prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.findUnique({
      where: { id: variantId },
      select: { productId: true, stock: true },
    });
    if (!variant) return { status: "not-found" } as const;

    const { count } = await tx.productVariant.updateMany({
      where: { id: variantId, stock: expectedStock },
      data: { stock },
    });
    if (count === 0) return { status: "conflict", currentStock: variant.stock } as const;

    await syncProductInStock(tx, [variant.productId]);
    return { status: "updated" } as const;
  });
}
