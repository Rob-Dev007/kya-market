"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/server/db";
import { ActionError, adminAction } from "@/server/actions";
import { updateDeliverySchema } from "./schemas";

export const updateDeliveryStatus = adminAction(updateDeliverySchema, async ({ id, deliveryStatus }) => {
  const order = await prisma.order.findUnique({ where: { id }, select: { status: true } });
  if (!order) throw new ActionError("Orden no encontrada");

  // No se despacha ni entrega una orden que no se ha pagado.
  if (deliveryStatus !== "pending" && order.status !== "complete") {
    throw new ActionError("La orden aún no está pagada");
  }

  await prisma.order.update({ where: { id }, data: { deliveryStatus } });

  revalidatePath("/admin/manage-orders");
  revalidatePath(`/order/${id}`);
  return { id, deliveryStatus };
});
