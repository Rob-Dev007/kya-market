import "server-only";
/**
 * Lista de emails que pueden ser ADMIN. Solo se aplica a identidades
 * cuyo email haya sido VERIFICADO por el proveedor (Google), nunca a
 * cuentas creadas con email/contraseña, porque esas no verifican nada.
 */
import { env } from "@/server/env";

let adminEmails: Set<string> | undefined;

function getAdminEmails(): Set<string> {
  adminEmails ??= new Set(
    env()
      .ADMIN_EMAILS.split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );
  return adminEmails;
}

export const isAdminEmail = (email: string | null | undefined): boolean =>
  !!email && getAdminEmails().has(email.trim().toLowerCase());
