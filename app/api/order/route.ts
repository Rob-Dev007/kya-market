import prisma from "@/server/db";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/guards";
import { jsonError, parseBody } from "@/server/http";
import { updateDeliverySchema } from "@/features/orders/schemas";

export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const body = await parseBody(req, updateDeliverySchema);
  if (body.error) return body.error;
  const { id, deliveryStatus } = body.data;

  const order = await prisma.order.findUnique({ where: { id }, select: { status: true } });
  if (!order) return jsonError("Orden no encontrada", 404);

  // No se despacha ni entrega una orden que no se ha pagado.
  if (deliveryStatus !== "pending" && order.status !== "complete") {
    return jsonError("La orden aún no está pagada", 409);
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { deliveryStatus },
  });

  return NextResponse.json(updated);
}
