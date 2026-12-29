import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/guards";
import { jsonError } from "@/server/http";
import { uploadImage } from "@/server/storage/cloudinary";
import { reportError } from "@/server/observability";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return jsonError("Se esperaba multipart/form-data", 400);
  }

  if (!(file instanceof File)) return jsonError("Archivo no encontrado", 400);
  if (!ALLOWED_TYPES.has(file.type)) return jsonError("Formato no permitido (jpeg, png, webp, avif)", 415);
  if (file.size > MAX_BYTES) return jsonError("La imagen supera los 5 MB", 413);

  try {
    const url = await uploadImage(Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ url });
  } catch (error) {
    reportError("upload", error);
    return jsonError("Error al subir la imagen", 502);
  }
}
