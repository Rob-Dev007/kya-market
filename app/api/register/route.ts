import bcrypt from "bcrypt";
import prisma from "@/libs/prismadb";
import { NextResponse } from "next/server";
import { jsonError, parseBody, prismaErrorCode } from "@/libs/api";
import { registerSchema } from "@/libs/validation";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export async function POST(req: Request) {
  const body = await parseBody(req, registerSchema);
  if (body.error) return body.error;
  const { name, email, password } = body.data; // email ya normalizado a minúsculas

  try {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) return jsonError("El usuario ya está registrado", 409);

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        hashedPassword,
        role: ADMIN_EMAILS.includes(email) ? "ADMIN" : "USER",
      },
      // Nunca devolver hashedPassword ni datos internos.
      select: { id: true, name: true, email: true },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") return jsonError("El usuario ya está registrado", 409);
    console.error("[register]", error);
    return jsonError("Error al registrar usuario", 500);
  }
}
