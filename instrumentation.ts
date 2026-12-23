/**
 * Se ejecuta una vez al arrancar el servidor (no durante el build).
 * Informa de inmediato si falta alguna variable de entorno, en lugar de
 * descubrirlo en la primera compra. No lanza: las páginas que no tocan
 * secretos (catálogo) siguen sirviendo, y todo lo que llame a env()
 * (auth, pagos, uploads) fallará con un error claro hasta corregirlo.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { validateEnv } = await import("@/server/env");
  const result = validateEnv();
  if (!result.ok) {
    console.error(`[env] Variables inválidas o ausentes: ${result.invalid.join(", ")}`);
  }
}
