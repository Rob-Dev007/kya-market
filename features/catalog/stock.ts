import "server-only";
import type { Prisma } from "@prisma/client";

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
