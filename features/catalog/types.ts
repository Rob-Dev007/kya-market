import type { Product, Review } from "@prisma/client";
import type { PublicUser } from "@/types";
import type { CatalogVariant } from "./variants";

/**
 * Producto listo para mostrar y calcular: priceCents ya resuelto (nunca null),
 * variantes resueltas (también las de productos sin migrar) e inStock derivado
 * de ellas.
 */
export type CatalogProduct = Omit<Product, "priceCents"> & {
  priceCents: number;
  variants: CatalogVariant[];
};

/** Producto con sus reviews y los datos públicos de cada autor. Seguro para componentes cliente. */
export type ProductWithReviews = CatalogProduct & {
  reviews: (Review & { user: PublicUser })[];
};
