import "server-only";
import { cache } from "react";
import { getServerSession } from "next-auth";
import prisma from "@/server/db";
import { getAuthOptions } from "@/server/auth/options";

export async function getSession() {
  return getServerSession(getAuthOptions());
}

/**
 * Usuario de la sesión actual, con solo los campos necesarios.
 * `cache` lo deduplica por petición: Navbar, página y guards comparten
 * una sola consulta. No carga órdenes; para eso hay consultas específicas.
 */
export const getCurrentUser = cache(async () => {
  try {
    const session = await getSession();
    if (!session?.user?.email) return null;

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
        updateAt: true,
        emailVerified: true,
      },
    });
    if (!user) return null;

    return {
      ...user,
      createdAt: user.createdAt.toISOString(),
      updateAt: user.updateAt.toISOString(),
      emailVerified: user.emailVerified?.toISOString() ?? null,
    };
  } catch (error) {
    console.error("[getCurrentUser]", error);
    return null;
  }
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
