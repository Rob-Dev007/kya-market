import "server-only";
import type { Prisma } from "@prisma/client";
import prisma from "@/server/db";
import { prismaErrorCode } from "@/server/http";
import { syncProductInStock } from "@/features/catalog/stock";

export type FulfillResult =
  | { status: "paid" }
  | { status: "already-processed" }
  | { status: "out-of-stock"; skus: string[] };

/** Aborta la transacción (rollback) cuando alguna variante no alcanza. */
class OutOfStockError extends Error {
  constructor(readonly skus: string[]) {
    super("Stock insuficiente");
  }
}

const MAX_ATTEMPTS = 5;

/** Espera creciente con jitter para que las transacciones en conflicto no choquen otra vez. */
const backoff = (attempt: number) =>
  new Promise((resolve) => setTimeout(resolve, attempt * 25 + Math.random() * 50));

/**
 * Marca una orden PENDING como PAID y descuenta el stock de sus variantes,
 * todo o nada, en una transacción:
 *  - la transición es condicional (solo desde PENDING): idempotente
 *  - cada descuento es un updateMany con `stock >= cantidad`: nunca deja
 *    stock negativo aunque dos pagos lleguen a la vez
 *  - si una variante no alcanza, se revierte todo y la orden sigue PENDING
 *    para que quien llama reembolse y la marque REFUNDED
 * Las líneas sin variante (productos sin migrar) no descuentan stock.
 */
export async function fulfillPaidOrder(orderId: string, address?: Prisma.AddressCreateInput): Promise<FulfillResult> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const { count } = await tx.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "PAID", ...(address && { address }) },
        });
        if (count === 0) return { status: "already-processed" } as const;

        const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { items: true } });

        const byVariant = new Map<string, { quantity: number; productId: string; label: string }>();
        for (const item of order.items) {
          if (!item.variantId) continue;
          const current = byVariant.get(item.variantId);
          byVariant.set(item.variantId, {
            productId: item.productId,
            label: item.sku ?? item.variantId,
            quantity: (current?.quantity ?? 0) + item.quantity,
          });
        }

        const short: string[] = [];
        for (const [variantId, { quantity, label }] of byVariant) {
          const updated = await tx.productVariant.updateMany({
            where: { id: variantId, stock: { gte: quantity } },
            data: { stock: { decrement: quantity } },
          });
          if (updated.count === 0) short.push(label);
        }
        if (short.length > 0) throw new OutOfStockError(short);

        await syncProductInStock(
          tx,
          [...byVariant.values()].map((line) => line.productId)
        );
        return { status: "paid" } as const;
      });
    } catch (error) {
      if (error instanceof OutOfStockError) return { status: "out-of-stock", skus: error.skus };
      // Conflicto de escritura con otra transacción (p. ej. dos pagos del mismo producto): se reintenta.
      // Agotados los intentos, el error llega al webhook (500) y Stripe reintenta más tarde.
      if (prismaErrorCode(error) === "P2034" && attempt < MAX_ATTEMPTS) {
        await backoff(attempt);
        continue;
      }
      throw error;
    }
  }
}

/** Tras reembolsar: solo una orden que sigue PENDING pasa a REFUNDED. */
export async function markOrderRefunded(orderId: string) {
  await prisma.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "REFUNDED" } });
}
