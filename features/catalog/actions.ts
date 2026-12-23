"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import prisma from "@/server/db";
import { ActionError, adminAction } from "@/server/actions";
import { prismaErrorCode } from "@/server/http";
import { deleteImagesByUrl } from "@/server/storage/cloudinary";
import { objectIdSchema } from "@/shared/validation";
import { createProductSchema, updateStockSchema } from "./schemas";

function revalidateCatalog() {
  revalidatePath("/");
  revalidatePath("/admin/manage-products");
}

export const createProduct = adminAction(createProductSchema, async (input) => {
  const product = await prisma.product.create({ data: input, select: { id: true } });
  revalidateCatalog();
  return product;
});

export const setProductStock = adminAction(updateStockSchema, async ({ id, inStock }) => {
  try {
    await prisma.product.update({ where: { id }, data: { inStock } });
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") throw new ActionError("Producto no encontrado");
    throw error;
  }
  revalidateCatalog();
  return { id, inStock };
});

export const deleteProduct = adminAction(z.object({ id: objectIdSchema }), async ({ id }) => {
  const product = await prisma.product.findUnique({ where: { id }, select: { images: true } });
  if (!product) throw new ActionError("Producto no encontrado");

  // Las reviews referencian al producto: se borran juntas o no se borra nada.
  await prisma.$transaction([
    prisma.review.deleteMany({ where: { productId: id } }),
    prisma.product.delete({ where: { id } }),
  ]);

  // Después del commit: si Cloudinary falla, el producto ya no existe igualmente.
  await deleteImagesByUrl(product.images.map((img) => img.image));

  revalidateCatalog();
  return { id };
});
