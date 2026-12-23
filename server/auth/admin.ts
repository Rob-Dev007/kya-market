import "server-only";
/**
 * Lista de emails que pueden ser ADMIN. Solo se aplica a identidades
 * cuyo email haya sido VERIFICADO por el proveedor (Google), nunca a
 * cuentas creadas con email/contraseña, porque esas no verifican nada.
 */
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

export const isAdminEmail = (email: string | null | undefined): boolean =>
  !!email && ADMIN_EMAILS.has(email.trim().toLowerCase());
