import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { getCurrentUser, type CurrentUser } from "@/server/auth/session";
import { reportError } from "@/server/observability";

/**
 * Las Server Actions son endpoints POST públicos: cualquiera puede invocarlas
 * con su ID aunque el formulario esté en una página de admin. Por eso TODA
 * acción se crea con uno de estos wrappers, que validan sesión, rol e input
 * antes de ejecutar nada.
 */

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/** Error esperado de negocio: su mensaje se muestra al usuario tal cual. */
export class ActionError extends Error {}

type Access = "public" | "user" | "admin";
type ContextFor<A extends Access> = A extends "public" ? { user: CurrentUser | null } : { user: CurrentUser };

function fieldErrorsOf(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (result[key] ??= []).push(issue.message);
  }
  return result;
}

function defineAction<A extends Access>(access: A) {
  return <S extends z.ZodType, T>(
    schema: S,
    handler: (input: z.infer<S>, ctx: ContextFor<A>) => Promise<T>
  ) =>
    async (rawInput: z.input<S>): Promise<ActionResult<T>> => {
      try {
        // Dentro del try: si la sesión no se puede resolver (BD caída), el cliente
        // recibe un error controlado en lugar de una promesa rechazada.
        const user = await getCurrentUser();
        if (access !== "public" && !user) return { ok: false, error: "Debes iniciar sesión" };
        if (access === "admin" && user?.role !== "ADMIN") return { ok: false, error: "Acceso denegado" };

        const parsed = schema.safeParse(rawInput);
        if (!parsed.success) {
          return { ok: false, error: "Datos inválidos", fieldErrors: fieldErrorsOf(parsed.error) };
        }

        const data = await handler(parsed.data, { user } as ContextFor<A>);
        return { ok: true, data };
      } catch (error) {
        unstable_rethrow(error); // redirect() / notFound() deben propagarse a Next
        if (error instanceof ActionError) return { ok: false, error: error.message };
        reportError("server-action", error);
        return { ok: false, error: "Ocurrió un error inesperado, inténtalo de nuevo" };
      }
    };
}

export const publicAction = defineAction("public");
export const userAction = defineAction("user");
export const adminAction = defineAction("admin");
