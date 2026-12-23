"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { toast } from "react-hot-toast";
import type { CartProduct } from "@/features/cart/types";
import { cartTotals, MAX_QUANTITY, MIN_QUANTITY } from "@/features/cart/reducer";
import { dispatch, getServerSnapshot, getSnapshot, subscribe } from "@/features/cart/store";

/**
 * API pública del carrito. Mantiene la forma anterior (UseCart) para no
 * tocar los componentes; el estado vive en features/cart/store.
 */
export function UseCart() {
  const { items, paymentIntent } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const totals = useMemo(() => cartTotals(items), [items]);

  const handleAddCart = useCallback((product: CartProduct) => {
    dispatch({ type: "add", product });
    toast.success("Producto agregado al carrito");
  }, []);

  const handleRemoveItemCart = useCallback((product: CartProduct) => {
    dispatch({ type: "remove", productId: product.id });
    toast.success("Producto eliminado con éxito");
  }, []);

  const handleQtyIncrease = useCallback((product: CartProduct) => {
    if (product.quantity >= MAX_QUANTITY) return toast.error("Limite máximo de productos");
    dispatch({ type: "increase", productId: product.id });
  }, []);

  const handleQtyDecrease = useCallback((product: CartProduct) => {
    if (product.quantity <= MIN_QUANTITY) return toast.error("Cantidad minima no permitida");
    dispatch({ type: "decrease", productId: product.id });
  }, []);

  const handleClearCart = useCallback(() => dispatch({ type: "clear" }), []);

  const handleSetPaymentIntent = useCallback(
    (value: string | null) => dispatch({ type: "setPaymentIntent", paymentIntent: value }),
    []
  );

  return {
    cartProducts: items.length > 0 ? items : null,
    cartTotalQty: totals.qty,
    cartTotalAmount: totals.amount,
    paymentIntent,
    handleAddCart,
    handleRemoveItemCart,
    handleQtyIncrease,
    handleQtyDecrease,
    handleClearCart,
    handleSetPaymentIntent,
  };
}
