"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/server/db";
import { ActionError, userAction } from "@/server/actions";
import { prismaErrorCode } from "@/server/http";
import { hasReceivedProduct } from "./queries";
import { ratingSchema } from "./schemas";

export const createReview = userAction(ratingSchema, async ({ productId, rating, comment }, { user }) => {
  // El autor sale siempre de la sesión; las reglas se verifican contra la BD.
  const [product, received] = await Promise.all([
    prisma.product.findUnique({ where: { id: productId }, select: { id: true } }),
    hasReceivedProduct(user.id, productId),
  ]);

  if (!product) throw new ActionError("Producto no encontrado");
  if (!received) throw new ActionError("Solo puedes calificar productos que ya recibiste");

  try {
    // El índice único @@unique([userId, productId]) decide de forma atómica.
    const review = await prisma.review.create({
      data: { userId: user.id, productId, rating, comment },
      select: { id: true },
    });
    revalidatePath(`/producto/${productId}`);
    return review;
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") throw new ActionError("Ya calificaste este producto");
    throw error;
  }
});
