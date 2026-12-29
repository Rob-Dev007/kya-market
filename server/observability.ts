import "server-only";
import * as Sentry from "@sentry/nextjs";

/**
 * Reporte de errores del servidor: siempre a la consola (logs de Vercel) y,
 * si Sentry está configurado, también como evento con su scope como tag.
 *
 * Hace falta para los errores que el código captura y convierte en una
 * respuesta controlada: esos nunca llegan a onRequestError.
 * El contexto va a Sentry tal cual: solo ids e importes, nunca emails,
 * direcciones ni tokens.
 */
type Context = Record<string, unknown>;

/** Excepción inesperada que se manejó (se respondió 500, se degradó…). */
export function reportError(scope: string, error: unknown, context?: Context): void {
  console.error(`[${scope}]`, error, ...(context ? [context] : []));
  Sentry.captureException(error, { tags: { scope }, extra: context });
}

/** Situación anómala sin excepción: un pago sin orden, un monto distinto, un reembolso automático. */
export function reportIncident(
  scope: string,
  message: string,
  context?: Context,
  level: "warning" | "error" = "error"
): void {
  (level === "warning" ? console.warn : console.error)(`[${scope}] ${message}`, ...(context ? [context] : []));
  Sentry.captureMessage(message, { level, tags: { scope }, extra: context });
}
