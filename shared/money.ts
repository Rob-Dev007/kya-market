/**
 * Dinero: siempre en centavos (enteros) dentro del sistema.
 * Solo se convierte a dólares para mostrarlo o al recibirlo de un formulario.
 */

/** Dólares → centavos sin errores de punto flotante (102.99 → 10299). */
export const toCents = (dollars: number): number => Math.round(dollars * 100);

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** 10299 → "$102.99" */
export const formatCents = (cents: number): string => usd.format(cents / 100);
