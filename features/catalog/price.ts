import { toCents } from "@/shared/money";

/**
 * Precio en centavos de un producto, tolerante a documentos sin migrar:
 * usa priceCents si existe y, si no, convierte el precio legacy en dólares.
 */
export const productPriceCents = (product: { priceCents: number | null; price: number }): number =>
  product.priceCents ?? toCents(product.price);
