import prisma from "@/server/db";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/guards";
import { jsonError, parseBody, prismaErrorCode } from "@/server/http";
import { createProductSchema, updateStockSchema } from "@/features/catalog/schemas";

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const body = await parseBody(req, createProductSchema);
  if (body.error) return body.error;

  try {
    const product = await prisma.product.create({ data: body.data });
    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("[product:create]", error);
    return jsonError("Error al crear el producto", 500);
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const body = await parseBody(req, updateStockSchema);
  if (body.error) return body.error;

  try {
    const product = await prisma.product.update({
      where: { id: body.data.id },
      data: { inStock: body.data.inStock },
    });
    return NextResponse.json(product);
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") return jsonError("Producto no encontrado", 404);
    console.error("[product:update]", error);
    return jsonError("Error al actualizar el producto", 500);
  }
}
