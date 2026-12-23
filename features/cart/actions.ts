"use server";

import { z } from "zod";
import prisma from "@/server/db";
import { publicAction } from "@/server/actions";
import { objectIdSchema } from "@/shared/validation";
import type { ServerProductInfo } from "./reducer";
import { cartProductInfoSelect, toCartProductInfo } from "./product-info";

/** Datos públicos y actuales de los productos del carrito (precio, stock, colores con stock). */
export const getCartProductsInfo = publicAction(
  z.object({ ids: z.array(objectIdSchema).max(50) }),
  async ({ ids }): Promise<ServerProductInfo[]> => {
    if (ids.length === 0) return [];
    const products = await prisma.product.findMany({ where: { id: { in: ids } }, select: cartProductInfoSelect });
    return products.map(toCartProductInfo);
  }
);
