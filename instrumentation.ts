/**
 * Se ejecuta una vez al arrancar el servidor (no durante el build).
 * Informa de inmediato si falta alguna variable de entorno, en lugar de
 * descubrirlo en la primera compra. No lanza: el catálogo sigue sirviendo
 * (el Navbar degrada a sesión cerrada), y lo que dependa de env() (auth,
 * pagos, uploads) fallará con el error boundary hasta corregirlo.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { validateEnv } = await import("@/server/env");
  const result = validateEnv();
  if (!result.ok) {
    console.error(`[env] Variables inválidas o ausentes: ${result.invalid.join(", ")}`);
  }
}
