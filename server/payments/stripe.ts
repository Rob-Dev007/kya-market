import "server-only";
import Stripe from "stripe";

let client: Stripe | undefined;

/** Cliente de Stripe perezoso: no falla en build si falta la variable de entorno. */
export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY no está configurada");
    client = new Stripe(key, { apiVersion: "2025-02-24.acacia" });
  }
  return client;
}

/** Convierte dólares a centavos sin errores de punto flotante (102.99 → 10299). */
export const toCents = (amount: number) => Math.round(amount * 100);

/** Mínimo que Stripe acepta para USD. */
export const STRIPE_MIN_AMOUNT_CENTS = 50;
