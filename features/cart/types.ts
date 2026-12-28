/** Variante de color seleccionada de un producto. */
export type SelectedImg = {
  color: string;
  colorCode: string;
  image: string;
};

/**
 * Línea del carrito. En el cliente es solo informativa: el servidor
 * recalcula precio, nombre e imagen desde la base de datos al pagar.
 */
export type CartProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  selectedImg: SelectedImg;
  quantity: number;
  /** Precio unitario en centavos. */
  priceCents: number;
};

const isNonEmptyString = (value: unknown): value is string => typeof value === "string" && value.length > 0;

function isSelectedImg(value: unknown): value is SelectedImg {
  if (typeof value !== "object" || value === null) return false;
  const img = value as Record<string, unknown>;
  return isNonEmptyString(img.color) && typeof img.colorCode === "string" && isNonEmptyString(img.image);
}

/**
 * Valida una línea leída de localStorage. Lo guardado ahí no es confiable:
 * versiones antiguas de la app, extensiones o ediciones manuales pueden dejar
 * datos con otra forma, y un solo elemento roto rompía el checkout.
 * Validación a mano para no cargar zod en el bundle del cliente.
 */
export function isCartProduct(value: unknown): value is CartProduct {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    isNonEmptyString(item.id) &&
    typeof item.name === "string" &&
    typeof item.description === "string" &&
    typeof item.category === "string" &&
    typeof item.brand === "string" &&
    isSelectedImg(item.selectedImg) &&
    Number.isInteger(item.quantity) &&
    (item.quantity as number) >= 1 &&
    (item.quantity as number) <= 99 &&
    Number.isSafeInteger(item.priceCents) &&
    (item.priceCents as number) >= 0
  );
}

/**
 * Carritos guardados antes del paso a centavos tienen `price` en dólares.
 * Se convierten en lugar de descartarlos para no vaciar el carrito del
 * usuario; el sync con el servidor corrige el precio de todas formas.
 */
export function upgradeLegacyCartItem(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  const { price, ...rest } = value as Record<string, unknown>;
  if ("priceCents" in rest || typeof price !== "number" || !Number.isFinite(price) || price < 0) return value;
  return { ...rest, priceCents: Math.round(price * 100) };
}
