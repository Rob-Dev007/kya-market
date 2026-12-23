import "server-only";
import prisma from "@/server/db";
import { isObjectId } from "@/shared/validation";
import { adminUserSelect, publicUserSelect } from "@/types";

/** Todas las órdenes, para el panel de admin. */
export async function getOrders() {
  return prisma.order.findMany({
    include: { user: { select: adminUserSelect } },
    orderBy: { createDate: "desc" },
  });
}

export async function getOrdersByUserId(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { user: { select: publicUserSelect } },
    orderBy: { createDate: "desc" },
  });
}

export async function getOrderById(orderId: string) {
  if (!isObjectId(orderId)) return null;
  return prisma.order.findUnique({ where: { id: orderId } });
}
