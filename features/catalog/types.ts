import type { Product, Review } from "@prisma/client";
import type { PublicUser } from "@/types";

/** Producto con priceCents ya resuelto (nunca null), apto para mostrar y calcular. */
export type CatalogProduct = Omit<Product, "priceCents"> & { priceCents: number };

/** Producto con sus reviews y los datos públicos de cada autor. Seguro para componentes cliente. */
export type ProductWithReviews = CatalogProduct & {
  reviews: (Review & { user: PublicUser })[];
};
