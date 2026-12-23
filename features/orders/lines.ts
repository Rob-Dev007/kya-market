import type { OrderLine, productCartType } from "@prisma/client";
import { toCents } from "@/shared/money";

/**
 * Líneas de una orden con lectura tolerante: las órdenes anteriores al
 * snapshot solo tienen `products` (precios en dólares) y se adaptan.
 */
export function orderLines(order: { items: OrderLine[]; products: productCartType[] }): OrderLine[] {
  if (order.items.length > 0) return order.items;
  return order.products.map((product) => ({
    productId: product.id,
    variantId: null,
    sku: null,
    name: product.name,
    brand: product.brand,
    category: product.category,
    color: product.selectedImg.color,
    colorCode: product.selectedImg.colorCode,
    image: product.selectedImg.image,
    quantity: product.quantity,
    unitPriceCents: toCents(product.price),
  }));
}
