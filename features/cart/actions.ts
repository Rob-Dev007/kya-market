"use server";

import { z } from "zod";
import prisma from "@/server/db";
import { publicAction } from "@/server/actions";
import { objectIdSchema } from "@/shared/validation";

export interface CartProductInfo {
  id: string;
  name: string;
  price: number;
  inStock: boolean;
  colors: string[];
}

/** Datos públicos y actuales de los productos del carrito (precio, stock, colores). */
export const getCartProductsInfo = publicAction(
  z.object({ ids: z.array(objectIdSchema).max(50) }),
  async ({ ids }): Promise<CartProductInfo[]> => {
    if (ids.length === 0) return [];
    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, price: true, inStock: true, images: { select: { color: true } } },
    });
    return products.map(({ images, ...product }) => ({ ...product, colors: images.map((img) => img.color) }));
  }
);
