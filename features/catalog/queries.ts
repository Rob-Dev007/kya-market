import "server-only";
import prisma from "@/server/db";
import type { Prisma } from "@prisma/client";
import { isObjectId } from "@/shared/validation";
import { publicUserSelect } from "@/types";
import { productPriceCents } from "./price";

const reviewsWithAuthor = {
  include: { user: { select: publicUserSelect } },
  orderBy: { createdData: "desc" },
} satisfies Prisma.Product$reviewsArgs;

/** Resuelve priceCents una sola vez en la capa de datos: la UI nunca ve el campo legacy como fuente. */
function withPriceCents<P extends { priceCents: number | null; price: number }>(
  product: P
): Omit<P, "priceCents"> & { priceCents: number } {
  return { ...product, priceCents: productPriceCents(product) };
}

interface ProductFilters {
  category?: string | null;
  searchTerm?: string;
}

export async function getProducts({ category, searchTerm = "" }: ProductFilters = {}) {
  const where: Prisma.ProductWhereInput = {
    ...(category && { category }),
    OR: [
      { name: { contains: searchTerm, mode: "insensitive" } },
      { description: { contains: searchTerm, mode: "insensitive" } },
    ],
  };

  const products = await prisma.product.findMany({ where, include: { reviews: reviewsWithAuthor } });
  return products.map(withPriceCents);
}

export async function getProductById(productId: string) {
  // Un ID mal formado haría fallar a Prisma: se trata como "no existe".
  if (!isObjectId(productId)) return null;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { reviews: reviewsWithAuthor },
  });
  return product ? withPriceCents(product) : null;
}
