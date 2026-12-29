import "server-only";
import { headers } from "next/headers";
import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env } from "@/server/env";
import { reportError, reportIncident } from "@/server/observability";

export interface RateLimitResult {
  success: boolean;
  /** Epoch en ms en que se libera el límite. */
  reset: number;
}

interface Limiter {
  limit(key: string): Promise<RateLimitResult>;
}

const toMs = (duration: Duration): number => {
  const [, amount, unit] = duration.match(/^(\d+)\s*(ms|s|m|h|d)$/) ?? [];
  const factor = { ms: 1, s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit as "ms"];
  return Number(amount) * factor;
};

/**
 * Ventana fija en memoria. SOLO para desarrollo: en serverless cada
 * instancia tiene su propio contador, así que no protege en producción.
 */
/** Tope de claves del limitador en memoria: evita que crezca sin límite. */
export const MEMORY_LIMITER_MAX_KEYS = 10_000;

export function createMemoryLimiter(max: number, window: Duration, now: () => number = Date.now): Limiter {
  const windowMs = toMs(window);
  const hits = new Map<string, { count: number; reset: number }>();

  /** Borra las ventanas vencidas y, si aún se supera el tope, las más antiguas (orden de inserción). */
  const prune = (t: number) => {
    for (const [key, entry] of hits) if (entry.reset <= t) hits.delete(key);
    for (const key of hits.keys()) {
      if (hits.size < MEMORY_LIMITER_MAX_KEYS) break;
      hits.delete(key);
    }
  };

  return {
    async limit(key) {
      const t = now();
      if (hits.size >= MEMORY_LIMITER_MAX_KEYS) prune(t);
      let entry = hits.get(key);
      if (!entry || entry.reset <= t) {
        hits.delete(key); // reinsertar al final mantiene el orden por antigüedad
        entry = { count: 0, reset: t + windowMs };
        hits.set(key, entry);
      }
      entry.count += 1;
      return { success: entry.count <= max, reset: entry.reset };
    },
  };
}

let redis: Redis | null | undefined;
let warned = false;

function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token, NODE_ENV } = env();
  redis = url && token ? new Redis({ url, token }) : null;
  if (!redis && NODE_ENV === "production" && !warned) {
    warned = true;
    reportIncident("rate-limit", "Sin UPSTASH_REDIS_REST_URL/TOKEN: el rate limiting en memoria NO protege en serverless");
  }
  return redis;
}

/** Si Redis no responde en este tiempo, la petición pasa (ver fail-open abajo). */
const REDIS_TIMEOUT_MS = 1_500;

/**
 * Envuelve un limitador en modo fail-open: si el backend falla (Redis caído,
 * token inválido…) se registra el error y la petición PASA.
 *
 * Decisión consciente: un fallo de Redis no debe impedir que todos los
 * usuarios inicien sesión. Durante el fallo la fuerza bruta sigue frenada
 * por el coste de bcrypt, y el error queda en los logs para actuar.
 */
export function failOpen(name: string, limiter: Limiter): Limiter {
  return {
    async limit(key) {
      try {
        return await limiter.limit(key);
      } catch (error) {
        reportError("rate-limit", error, { reason: "Fallo del backend: se deja pasar la petición", limiter: name });
        return { success: true, reset: 0 };
      }
    },
  };
}

function createLimiter(name: string, max: number, window: Duration): Limiter {
  let impl: Limiter | undefined;
  return failOpen(name, {
    limit(key) {
      if (!impl) {
        const client = getRedis();
        impl = client
          ? new Ratelimit({
              redis: client,
              limiter: Ratelimit.slidingWindow(max, window),
              prefix: `rl:${name}`,
              timeout: REDIS_TIMEOUT_MS, // por defecto 5 s: demasiado para un login
            })
          : createMemoryLimiter(max, window);
      }
      return impl.limit(key);
    },
  });
}

/** Límites por caso de uso. Ajustar aquí, no en cada llamada. */
export const rateLimits = {
  loginByIp: createLimiter("login-ip", 20, "15 m"),
  // Email + IP: frena la fuerza bruta desde un origen sin permitir que un
  // atacante bloquee el acceso de la víctima desde la conexión de ella.
  loginByEmailAndIp: createLimiter("login-email-ip", 8, "15 m"),
  // Solo email, con umbral alto: frena ataques distribuidos (muchas IPs)
  // contra una cuenta. Bloquear así a una víctima exige mucho volumen.
  loginByEmail: createLimiter("login-email", 50, "15 m"),
  registerByIp: createLimiter("register-ip", 5, "1 h"),
};

/**
 * IP del cliente. En Vercel, x-real-ip y x-forwarded-for los fija la
 * plataforma (el valor del cliente se sobrescribe). Detrás de otro proxy,
 * revisar qué cabecera es confiable.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function retryAfterMinutes(reset: number): number {
  return Math.max(1, Math.ceil((reset - Date.now()) / 60_000));
}
