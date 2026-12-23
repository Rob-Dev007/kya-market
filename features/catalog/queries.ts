import "server-only";
import prisma from "@/server/db";
import type { Prisma } from "@prisma/client";
import { isObjectId } from "@/shared/validation";
import { publicUserSelect } from "@/types";
import { productPriceCents } from "./price";
import { isVariantAvailable, resolveVariants, type CatalogVariant } from "./variants";

const reviewsWithAuthor = {
  include: { user: { select: publicUserSelect } },
  orderBy: { createdData: "desc" },
} satisfies Prisma.Product$reviewsArgs;

const catalogInclude = {
  reviews: reviewsWithAuthor,
  variants: { orderBy: { id: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof catalogInclude }>;

/**
 * Resuelve en la capa de datos lo que tiene lectura tolerante (precio y
 * variantes): la UI nunca usa los campos legacy como fuente.
 */
function toCatalogProduct({ variants: rows, ...product }: ProductRow): Omit<ProductRow, "priceCents" | "variants"> & {
  priceCents: number;
  variants: CatalogVariant[];
} {
  const variants = resolveVariants({ ...product, variants: rows });
  return {
    ...product,
    priceCents: productPriceCents(product),
    variants,
    inStock: variants.some(isVariantAvailable),
  };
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

  const products = await prisma.product.findMany({ where, include: catalogInclude });
  return products.map(toCatalogProduct);
}

export async function getProductById(productId: string) {
  // Un ID mal formado haría fallar a Prisma: se trata como "no existe".
  if (!isObjectId(productId)) return null;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: catalogInclude,
  });
  return product ? toCatalogProduct(product) : null;
}
