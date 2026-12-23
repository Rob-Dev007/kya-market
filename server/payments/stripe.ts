import "server-only";
import Stripe from "stripe";
import { env } from "@/server/env";

let client: Stripe | undefined;

/** Cliente de Stripe perezoso: se crea en el primer uso, no al importar el módulo. */
export function getStripe(): Stripe {
  if (!client) {
    client = new Stripe(env().STRIPE_SECRET_KEY, { apiVersion: "2025-02-24.acacia" });
  }
  return client;
}

/** Convierte dólares a centavos sin errores de punto flotante (102.99 → 10299). */
export const toCents = (amount: number) => Math.round(amount * 100);

/** Mínimo que Stripe acepta para USD. */
export const STRIPE_MIN_AMOUNT_CENTS = 50;
