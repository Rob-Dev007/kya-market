import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

type ParseResult<T> = { data: T; error?: never } | { data?: never; error: NextResponse };

/**
 * Lee el body JSON y lo valida con un schema de zod.
 * Nunca lanza: devuelve la respuesta de error lista para retornar.
 */
export async function parseBody<S extends z.ZodType>(
  req: Request,
  schema: S
): Promise<ParseResult<z.infer<S>>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: jsonError("El cuerpo de la petición no es JSON válido", 400) };
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    return {
      error: NextResponse.json(
        { error: "Datos inválidos", issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
        { status: 422 }
      ),
    };
  }

  return { data: result.data };
}

/** Código de error de Prisma, si lo hay (P2002 = clave única duplicada, P2025 = registro no encontrado). */
export function prismaErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}
