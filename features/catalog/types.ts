import type { Product, Review } from "@prisma/client";
import type { PublicUser } from "@/types";

/** Producto con sus reviews y los datos públicos de cada autor. Seguro para componentes cliente. */
export interface ProductWithReviews extends Product {
  reviews: (Review & { user: PublicUser })[];
}
