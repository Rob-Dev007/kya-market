import type { ErrorEvent } from "@sentry/nextjs";

/**
 * Configuración común de Sentry para navegador, Node y Edge.
 *
 * Sin NEXT_PUBLIC_SENTRY_DSN el SDK queda desactivado (desarrollo, CI,
 * forks): la app funciona igual y los errores solo van a la consola.
 * Se lee process.env aquí y no con env() porque se ejecuta antes que nada
 * y en el navegador, donde env() no existe. El DSN no es secreto.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** Cabeceras que pueden llevar credenciales o datos personales. */
const SENSITIVE_HEADERS = ["cookie", "authorization", "stripe-signature", "x-forwarded-for", "x-real-ip"];

/**
 * Última barrera antes de enviar un evento: nunca salen cookies de sesión,
 * firmas de Stripe ni el email o la IP del usuario.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const headers = event.request?.headers;
  if (headers) {
    for (const name of Object.keys(headers)) {
      if (SENSITIVE_HEADERS.includes(name.toLowerCase())) headers[name] = "[filtrado]";
    }
  }
  if (event.request) delete event.request.cookies;
  if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined;
  return event;
}

export const sentryOptions = {
  dsn,
  enabled: Boolean(dsn),
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  // 10 % de las transacciones: suficiente para ver la latencia sin agotar la cuota.
  tracesSampleRate: 0.1,
  // Nada de IPs, cookies ni cuerpos de petición por defecto.
  sendDefaultPii: false,
  beforeSend: scrubEvent,
};
