/**
 * Devuelve una ruta interna segura para redirigir tras el login.
 * Rechaza URLs absolutas y protocol-relative (//evil.com, /\evil.com)
 * para que callbackUrl no se pueda usar como redirección abierta.
 */
export function safeRedirectPath(value: unknown, fallback = "/cart"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
