import "server-only";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { AuthOptions } from "next-auth";
import GoogleProvider, { type GoogleProfile } from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import prisma from "@/server/db";
import { env } from "@/server/env";
import { isAdminEmail } from "@/server/auth/admin";
import { clientIp, rateLimits, retryAfterMinutes } from "@/server/rate-limit";

const INVALID_CREDENTIALS = "Credenciales inválidas";

function buildAuthOptions(): AuthOptions {
  const config = env();

  return {
    adapter: PrismaAdapter(prisma),
    providers: [
      GoogleProvider({
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
      }),
      CredentialsProvider({
        name: "credentials",
        credentials: {
          email: { label: "email", type: "email" },
          password: { label: "password", type: "password" },
        },
        async authorize(credentials) {
          if (!credentials?.email || !credentials.password) throw new Error(INVALID_CREDENTIALS);

          // Antes de tocar la BD o bcrypt: por IP (fuerza bruta) y por email (ataque distribuido a una cuenta).
          const [byIp, byEmail] = await Promise.all([
            rateLimits.loginByIp.limit(await clientIp()),
            rateLimits.loginByEmail.limit(credentials.email.trim().toLowerCase()),
          ]);
          if (!byIp.success || !byEmail.success) {
            const reset = Math.max(byIp.success ? 0 : byIp.reset, byEmail.success ? 0 : byEmail.reset);
            throw new Error(`Demasiados intentos. Intenta en ${retryAfterMinutes(reset)} min.`);
          }

          // Búsqueda insensible a mayúsculas: el registro guarda emails en minúsculas,
          // pero hay cuentas antiguas guardadas tal como se escribieron.
          const user = await prisma.user.findFirst({
            where: { email: { equals: credentials.email.trim(), mode: "insensitive" } },
          });
          if (!user?.hashedPassword) throw new Error(INVALID_CREDENTIALS);

          const correctPassword = await bcrypt.compare(credentials.password, user.hashedPassword);
          if (!correctPassword) throw new Error(INVALID_CREDENTIALS);

          // Solo lo necesario para la sesión: el hash no sale de esta función.
          return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role };
        },
      }),
    ],
    callbacks: {
      async jwt({ token, user, account, profile }) {
        if (user) {
          token.role = user.role;

          // Única vía de promoción a ADMIN: login con Google y email verificado por Google.
          // Las cuentas con contraseña nunca se promueven, porque nadie verificó su email.
          const googleVerified =
            account?.provider === "google" && (profile as GoogleProfile | undefined)?.email_verified === true;

          if (googleVerified && user.role !== "ADMIN" && isAdminEmail(user.email)) {
            await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
            token.role = "ADMIN";
          }
        }
        return token;
      },
      async session({ session, token }) {
        if (token && session.user) session.user.role = token.role;
        return session;
      },
    },
    pages: { signIn: "/login" },
    debug: config.NODE_ENV === "development",
    session: { strategy: "jwt" },
    secret: config.NEXTAUTH_SECRET,
  };
}

let cached: AuthOptions | undefined;

/**
 * Opciones de NextAuth construidas en el primer uso, no al importar el módulo.
 * Así una variable de entorno ausente no rompe el import de todas las páginas.
 */
export function getAuthOptions(): AuthOptions {
  cached ??= buildAuthOptions();
  return cached;
}
