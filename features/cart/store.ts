import { cartReducer, EMPTY_CART, type CartAction, type CartState } from "./reducer";
import { isCartProduct, upgradeLegacyCartItem, type CartProduct } from "./types";

/**
 * Store externo del carrito, persistido en localStorage y consumido con
 * useSyncExternalStore. Se mantienen las claves históricas para no
 * vaciar los carritos existentes de los usuarios.
 */
const ITEMS_KEY = "KyAMarketItems";
const PAYMENT_INTENT_KEY = "kyAMarketPaymentIntent";

let state: CartState = EMPTY_CART;
let hydrated = false;
const listeners = new Set<() => void>();

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null; // JSON corrupto o storage bloqueado: se empieza vacío
  }
}

function load(): CartState {
  const stored = readJson<unknown>(ITEMS_KEY);
  const paymentIntent = readJson<unknown>(PAYMENT_INTENT_KEY);

  // Se descartan los elementos inválidos y los ids duplicados en lugar de confiar en la forma.
  const seen = new Set<string>();
  let upgraded = false;
  const items: CartProduct[] = [];
  for (const raw of Array.isArray(stored) ? stored : []) {
    const item = upgradeLegacyCartItem(raw);
    if (item !== raw) upgraded = true;
    if (!isCartProduct(item) || seen.has(item.id)) continue;
    seen.add(item.id);
    items.push(item);
  }

  const state: CartState = {
    items,
    paymentIntent: typeof paymentIntent === "string" && paymentIntent.startsWith("pi_") ? paymentIntent : null,
  };

  // Si hubo que limpiar algo, se reescribe el storage ya saneado.
  if (upgraded || (Array.isArray(stored) && stored.length !== items.length)) persist(state);
  return state;
}

function persist(next: CartState) {
  try {
    window.localStorage.setItem(ITEMS_KEY, JSON.stringify(next.items));
    window.localStorage.setItem(PAYMENT_INTENT_KEY, JSON.stringify(next.paymentIntent));
  } catch {
    // Storage lleno o en modo privado: el carrito sigue funcionando en memoria.
  }
}

const notify = () => listeners.forEach((listener) => listener());

export function getSnapshot(): CartState {
  if (!hydrated && typeof window !== "undefined") {
    state = load();
    hydrated = true;
  }
  return state;
}

/** En el servidor y durante la hidratación el carrito está vacío: evita desajustes de HTML. */
export const getServerSnapshot = (): CartState => EMPTY_CART;

function onStorage(event: StorageEvent) {
  if (event.key !== ITEMS_KEY && event.key !== PAYMENT_INTENT_KEY) return;
  state = load(); // otra pestaña cambió el carrito
  notify();
}

export function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function dispatch(action: CartAction) {
  const next = cartReducer(getSnapshot(), action);
  if (next === state) return;
  state = next;
  persist(state);
  notify();
}
