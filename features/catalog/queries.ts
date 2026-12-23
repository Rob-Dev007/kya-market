import "server-only";
import prisma from "@/server/db";
import type { Prisma } from "@prisma/client";
import { isObjectId } from "@/shared/validation";
import { publicUserSelect } from "@/types";

const reviewsWithAuthor = {
  include: { user: { select: publicUserSelect } },
  orderBy: { createdData: "desc" },
} satisfies Prisma.Product$reviewsArgs;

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

  return prisma.product.findMany({ where, include: { reviews: reviewsWithAuthor } });
}

export async function getProductById(productId: string) {
  // Un ID mal formado haría fallar a Prisma: se trata como "no existe".
  if (!isObjectId(productId)) return null;

  return prisma.product.findUnique({
    where: { id: productId },
    include: { reviews: reviewsWithAuthor },
  });
}
