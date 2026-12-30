export const TEST_DATABASE = "kya-test";
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/**
 * Los tests de integración vacían todas las colecciones antes de cada test.
 * Si por error de configuración apuntaran a otra base (p. ej. la de Atlas
 * del .env), la borrarían: se aborta salvo que sea la base efímera local.
 */
export function assertTestDatabase(url: string | undefined): string {
  let parsed: URL | undefined;
  try {
    parsed = url ? new URL(url) : undefined;
  } catch {
    parsed = undefined;
  }

  const database = parsed?.pathname.replace(/^\//, "");
  if (!parsed || parsed.protocol !== "mongodb:" || !LOCAL_HOSTS.has(parsed.hostname) || database !== TEST_DATABASE) {
    throw new Error(
      `Los tests de integración solo se ejecutan contra el MongoDB efímero local (base "${TEST_DATABASE}"). ` +
        "Ejecútalos con `npm run test:integration`."
    );
  }
  return url!;
}
