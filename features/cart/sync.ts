import { getCartProductsInfo } from "./actions";
import { dispatch, getSnapshot } from "./store";

export interface CartSyncSummary {
  removed: string[];
  repriced: string[];
}

/**
 * Actualiza el carrito con los datos actuales del servidor y devuelve qué
 * cambió. El servidor sigue siendo la autoridad al pagar; esto solo evita
 * mostrar precios o productos desactualizados.
 */
export async function syncCartWithServer(): Promise<CartSyncSummary | null> {
  const before = getSnapshot().items;
  if (before.length === 0) return null;

  const result = await getCartProductsInfo({ ids: before.map((item) => item.id) });
  if (!result.ok) return null; // sin conexión o error: se conserva el carrito tal cual

  dispatch({ type: "sync", products: result.data });

  const after = new Map(getSnapshot().items.map((item) => [item.id, item]));
  return {
    removed: before.filter((item) => !after.has(item.id)).map((item) => item.name),
    repriced: before
      .filter((item) => after.has(item.id) && after.get(item.id)!.priceCents !== item.priceCents)
      .map((item) => item.name),
  };
}
