import prisma from "@/server/db";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/guards";
import { jsonError } from "@/server/http";
import { isObjectId } from "@/shared/validation";
import { deleteImagesByUrl } from "@/server/storage/cloudinary";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isObjectId(id)) return jsonError("ID inválido", 400);

  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, images: true } });
  if (!product) return jsonError("Producto no encontrado", 404);

  try {
    // Las reviews referencian al producto: se borran juntas o no se borra nada.
    await prisma.$transaction([
      prisma.review.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } }),
    ]);
  } catch (error) {
    console.error("[product:delete]", error);
    return jsonError("Error al eliminar el producto", 500);
  }

  // Las imágenes se limpian después: si Cloudinary falla, el producto ya no existe igualmente.
  await deleteImagesByUrl(product.images.map((img) => img.image));

  return NextResponse.json({ id });
}
