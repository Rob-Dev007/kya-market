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
 * Los errores de validación de Prisma incluyen en el mensaje los argumentos
 * de la consulta (email, hash de la contraseña…) con cualquier errorFormat.
 * Se elimina ese bloque y se enmascaran emails y hashes bcrypt sueltos.
 */
const PRISMA_ARGS = /(invocation:)\s*\n\{\n[\s\S]*?\n\}\n/g;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const BCRYPT_HASH = /\$2[abxy]?\$\d{2}\$[./A-Za-z0-9]+/g;

export function redactText(text: string): string {
  return text
    .replace(PRISMA_ARGS, "$1 [argumentos filtrados]\n")
    .replace(EMAIL, "[email]")
    .replace(BCRYPT_HASH, "[hash]");
}

/** Aplica redactText a todos los strings de un valor (contexto extra), con profundidad acotada. */
function redactDeep(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return redactText(value);
  if (depth > 5 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => redactDeep(item, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, redactDeep(item, depth + 1)]));
}

/**
 * Última barrera antes de enviar un evento: nunca salen cookies de sesión,
 * firmas de Stripe, IPs, emails ni hashes de contraseñas, aunque vengan
 * dentro del mensaje de una excepción.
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

  if (event.message) event.message = redactText(event.message);
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = redactText(exception.value);
  }
  for (const breadcrumb of event.breadcrumbs ?? []) {
    if (breadcrumb.message) breadcrumb.message = redactText(breadcrumb.message);
  }
  if (event.extra) event.extra = redactDeep(event.extra) as ErrorEvent["extra"];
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
