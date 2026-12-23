import "server-only";
import { getCurrentUser } from "@/server/auth/session";
import { jsonError } from "@/server/http";
import type { NextResponse } from "next/server";

type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

type GuardResult = { user: CurrentUser; error?: never } | { user?: never; error: NextResponse };

/**
 * Guards para route handlers. La autorización vive aquí, en el servidor,
 * y no en el proxy/middleware: el proxy solo puede redirigir.
 */
export async function requireUser(): Promise<GuardResult> {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError("No autenticado", 401) };
  return { user };
}

export async function requireAdmin(): Promise<GuardResult> {
  const result = await requireUser();
  if (result.error) return result;
  if (result.user.role !== "ADMIN") return { error: jsonError("Acceso denegado", 403) };
  return result;
}
