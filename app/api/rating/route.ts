import prisma from "@/server/db";
import { NextResponse } from "next/server";
import { requireUser } from "@/server/guards";
import { jsonError, parseBody, prismaErrorCode } from "@/server/http";
import { ratingSchema } from "@/features/reviews/schemas";

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const userId = auth.user.id; // siempre de la sesión, nunca del body

  const body = await parseBody(req, ratingSchema);
  if (body.error) return body.error;
  const { productId, rating, comment } = body.data;

  // Todas las reglas se verifican contra la base de datos, no contra lo que envía el cliente.
  const [product, deliveredOrder] = await Promise.all([
    prisma.product.findUnique({ where: { id: productId }, select: { id: true } }),
    prisma.order.findFirst({
      where: { userId, deliveryStatus: "delivered", products: { some: { id: productId } } },
      select: { id: true },
    }),
  ]);

  if (!product) return jsonError("Producto no encontrado", 404);
  if (!deliveredOrder) return jsonError("Solo puedes calificar productos que ya recibiste", 403);

  // Sin "comprobar y luego crear": el índice único @@unique([userId, productId])
  // decide de forma atómica, incluso con peticiones simultáneas.
  try {
    const review = await prisma.review.create({
      data: { userId, productId, rating, comment },
    });
    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") return jsonError("Ya calificaste este producto", 409);
    throw error;
  }
}
