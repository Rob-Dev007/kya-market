import "server-only";
import { z } from "zod";

/**
 * Variables de entorno del servidor, validadas.
 * Nunca leas process.env directamente fuera de este archivo.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  DATABASE_URL: z.string().min(1),

  NEXTAUTH_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  ADMIN_EMAILS: z.string().default(""),

  STRIPE_SECRET_KEY: z.string().startsWith("sk_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),

  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_KEY_SECRET: z.string().min(1),

  // Opcionales: sin ellas el rate limiting usa memoria local (solo apto para desarrollo).
  UPSTASH_REDIS_REST_URL: z.url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Durante `next build` los secretos no tienen por qué existir (p. ej. en CI):
 * se omite la validación y cada valor se valida en su primer uso en runtime.
 */
const shouldSkip = () =>
  process.env.SKIP_ENV_VALIDATION === "1" || process.env.NEXT_PHASE === "phase-production-build";

let cached: Env | undefined;

/** Devuelve solo los NOMBRES de las variables inválidas: nunca sus valores. */
export function validateEnv(): { ok: true; env: Env } | { ok: false; invalid: string[] } {
  const result = envSchema.safeParse(process.env);
  if (result.success) return { ok: true, env: result.data };
  return { ok: false, invalid: [...new Set(result.error.issues.map((issue) => issue.path.join(".")))] };
}

export function env(): Env {
  if (cached) return cached;
  if (shouldSkip()) return process.env as unknown as Env;

  const result = validateEnv();
  if (!result.ok) {
    throw new Error(`Variables de entorno inválidas o ausentes: ${result.invalid.join(", ")}`);
  }
  cached = result.env;
  return cached;
}
