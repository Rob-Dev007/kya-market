"use server";

import bcrypt from "bcrypt";
import prisma from "@/server/db";
import { ActionError, publicAction } from "@/server/actions";
import { prismaErrorCode } from "@/server/http";
import { clientIp, rateLimits, retryAfterMinutes } from "@/server/rate-limit";
import { registerSchema } from "./schemas";

const BCRYPT_COST = 12;

export const registerUser = publicAction(registerSchema, async ({ name, email, password }) => {
  const { success, reset } = await rateLimits.registerByIp.limit(await clientIp());
  if (!success) {
    throw new ActionError(`Demasiados registros desde tu conexión. Intenta en ${retryAfterMinutes(reset)} min.`);
  }

  // El email ya llega normalizado a minúsculas; la búsqueda insensible cubre cuentas antiguas.
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) throw new ActionError("El usuario ya está registrado");

  try {
    return await prisma.user.create({
      data: {
        name,
        email,
        hashedPassword: await bcrypt.hash(password, BCRYPT_COST),
        // Siempre USER: este email no está verificado. Ver server/auth/admin.ts.
        role: "USER",
      },
      // Nunca devolver hashedPassword ni datos internos.
      select: { id: true },
    });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") throw new ActionError("El usuario ya está registrado");
    throw error;
  }
});
