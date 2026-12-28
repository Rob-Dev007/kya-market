"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import prisma from "@/server/db";
import { ActionError, adminAction } from "@/server/actions";
import { prismaErrorCode } from "@/server/http";
import { deleteImagesByUrl } from "@/server/storage/cloudinary";
import { objectIdSchema } from "@/shared/validation";
import { createProductSchema, setVariantStockSchema } from "./schemas";
import { toCents } from "@/shared/money";
import { buildSku } from "./variants";
import { setVariantStockIfUnchanged } from "./stock";

function revalidateCatalog() {
  revalidatePath("/");
  revalidatePath("/admin/manage-products");
}

export const createProduct = adminAction(createProductSchema, async ({ price, variants, ...input }) => {
  // El SKU incluye el id del producto, así que las variantes se crean después,
  // en la misma transacción: o queda el producto con todas sus variantes o nada.
  const product = await prisma
    .$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          ...input,
          // El formulario envía dólares; se guarda en centavos y también el legacy (rollback).
          priceCents: toCents(price),
          price,
          images: variants.map(({ color, colorCode, image }) => ({ color, colorCode, image })),
          inStock: variants.some((variant) => variant.stock > 0),
        },
        select: { id: true },
      });
      await tx.productVariant.createMany({
        data: variants.map((variant) => ({ ...variant, productId: created.id, sku: buildSku(created.id, variant.color) })),
      });
      return created;
    })
    .catch((error: unknown) => {
      // "Azul Marino" y "Azul-Marino" generan el mismo SKU.
      if (prismaErrorCode(error) === "P2002") throw new ActionError("Dos colores generan el mismo SKU");
      throw error;
    });
  revalidateCatalog();
  return product;
});

/** Fija el stock de un color sin pisar ventas concurrentes (ver setVariantStockIfUnchanged). */
export const setVariantStock = adminAction(setVariantStockSchema, async ({ variantId, stock, expectedStock }) => {
  const result = await setVariantStockIfUnchanged(variantId, stock, expectedStock);
  if (result.status === "not-found") throw new ActionError("Variante no encontrada");
  if (result.status === "conflict") {
    throw new ActionError(
      `El stock cambió a ${result.currentStock} mientras editabas (probablemente por una venta). Revisa el valor y vuelve a guardar.`
    );
  }
  revalidateCatalog();
  return { variantId, stock };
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
