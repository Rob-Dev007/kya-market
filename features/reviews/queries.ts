import "server-only";
import prisma from "@/server/db";

/** ¿El usuario tiene alguna orden entregada que incluya este producto? */
export async function hasReceivedProduct(userId: string, productId: string): Promise<boolean> {
  const order = await prisma.order.findFirst({
    where: {
      userId,
      deliveryStatus: "DELIVERED",
      // Órdenes nuevas (items) y anteriores al snapshot (products).
      OR: [{ items: { some: { productId } } }, { products: { some: { id: productId } } }],
    },
    select: { id: true },
  });
  return order !== null;
}

/** Puede calificar si recibió el producto y aún no lo calificó. */
export async function canReviewProduct(userId: string, productId: string): Promise<boolean> {
  const [received, existing] = await Promise.all([
    hasReceivedProduct(userId, productId),
    prisma.review.findFirst({ where: { userId, productId }, select: { id: true } }),
  ]);
  return received && existing === null;
}
