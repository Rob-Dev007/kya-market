import type { CartProduct } from "./types";

export const MAX_QUANTITY = 99;
export const MIN_QUANTITY = 1;

export interface CartState {
  items: CartProduct[];
  paymentIntent: string | null;
}

export const EMPTY_CART: CartState = Object.freeze({ items: [], paymentIntent: null }) as CartState;

export type CartAction =
  | { type: "add"; product: CartProduct }
  | { type: "remove"; productId: string }
  | { type: "increase"; productId: string }
  | { type: "decrease"; productId: string }
  | { type: "clear" }
  | { type: "setPaymentIntent"; paymentIntent: string | null };

const changeQuantity = (items: CartProduct[], productId: string, delta: number) =>
  items.map((item) =>
    item.id === productId
      ? { ...item, quantity: Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, item.quantity + delta)) }
      : item
  );

/** Reducer puro: nunca muta el estado recibido y no tiene efectos secundarios. */
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "add":
      if (state.items.some((item) => item.id === action.product.id)) return state;
      return { ...state, items: [...state.items, action.product] };
    case "remove":
      return { ...state, items: state.items.filter((item) => item.id !== action.productId) };
    case "increase":
      return { ...state, items: changeQuantity(state.items, action.productId, +1) };
    case "decrease":
      return { ...state, items: changeQuantity(state.items, action.productId, -1) };
    case "clear":
      return { ...state, items: [] };
    case "setPaymentIntent":
      return { ...state, paymentIntent: action.paymentIntent };
  }
}

export function cartTotals(items: CartProduct[]) {
  return items.reduce(
    (acc, item) => ({ qty: acc.qty + item.quantity, amount: acc.amount + item.price * item.quantity }),
    { qty: 0, amount: 0 }
  );
}
