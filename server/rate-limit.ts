import "server-only";
import { headers } from "next/headers";
import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env } from "@/server/env";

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
export function createMemoryLimiter(max: number, window: Duration, now: () => number = Date.now): Limiter {
  const windowMs = toMs(window);
  const hits = new Map<string, { count: number; reset: number }>();

  return {
    async limit(key) {
      const t = now();
      let entry = hits.get(key);
      if (!entry || entry.reset <= t) {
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
    console.error("[rate-limit] Sin UPSTASH_REDIS_REST_URL/TOKEN: el rate limiting en memoria NO protege en serverless");
  }
  return redis;
}

function createLimiter(name: string, max: number, window: Duration): Limiter {
  let impl: Limiter | undefined;
  return {
    limit(key) {
      if (!impl) {
        const client = getRedis();
        impl = client
          ? new Ratelimit({ redis: client, limiter: Ratelimit.slidingWindow(max, window), prefix: `rl:${name}` })
          : createMemoryLimiter(max, window);
      }
      return impl.limit(key);
    },
  };
}

/** Límites por caso de uso. Ajustar aquí, no en cada llamada. */
export const rateLimits = {
  loginByIp: createLimiter("login-ip", 20, "15 m"),
  // Por cuenta: frena la fuerza bruta distribuida contra un email concreto.
  loginByEmail: createLimiter("login-email", 8, "15 m"),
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
