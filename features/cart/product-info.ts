import { productPriceCents } from "@/features/catalog/price";
import { isVariantAvailable, resolveVariants } from "@/features/catalog/variants";
import type { ServerProductInfo } from "./reducer";

export const cartProductInfoSelect = {
  id: true,
  name: true,
  price: true,
  priceCents: true,
  inStock: true,
  images: true,
  variants: true,
} as const;

type ProductForCart = Parameters<typeof resolveVariants>[0] & {
  id: string;
  name: string;
  price: number;
  priceCents: number | null;
};

/** Estado actual de un producto para el carrito: precio resuelto y solo los colores con stock. */
export function toCartProductInfo({ id, name, price, priceCents, ...product }: ProductForCart): ServerProductInfo {
  const available = resolveVariants(product).filter(isVariantAvailable);
  return {
    id,
    name,
    priceCents: productPriceCents({ price, priceCents }),
    inStock: available.length > 0,
    colors: available.map((variant) => variant.color),
  };
}
