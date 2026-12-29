import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { env } from "@/server/env";
import { reportError } from "@/server/observability";

let configured = false;

function getCloudinary() {
  if (!configured) {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_KEY_SECRET } = env();
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_KEY_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

const UPLOAD_FOLDER = "products";

export function uploadImage(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    getCloudinary()
      .uploader.upload_stream({ folder: UPLOAD_FOLDER, resource_type: "image" }, (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url) return reject(new Error("Cloudinary no devolvió una URL"));
        resolve(result.secure_url);
      })
      .end(buffer);
  });
}

/**
 * Extrae el public_id de una URL de Cloudinary.
 * https://res.cloudinary.com/<cloud>/image/upload/v123/products/abc.jpg → products/abc
 * Solo acepta imágenes de nuestra carpeta para no borrar nada ajeno.
 */
export function publicIdFromUrl(url: string): string | null {
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname !== "res.cloudinary.com") return null;

    const match = pathname.match(/\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
    const publicId = match?.[1];
    if (!publicId || !publicId.startsWith(`${UPLOAD_FOLDER}/`)) return null;

    return publicId;
  } catch {
    return null;
  }
}

/** Borra las imágenes en segundo plano. Un fallo aquí no debe revertir el borrado del producto. */
export async function deleteImagesByUrl(urls: string[]): Promise<void> {
  const publicIds = urls.map(publicIdFromUrl).filter((id): id is string => id !== null);
  if (publicIds.length === 0) return;

  try {
    await getCloudinary().api.delete_resources(publicIds, { resource_type: "image" });
  } catch (error) {
    reportError("cloudinary", error, { reason: "No se pudieron borrar imágenes", publicIds });
  }
}
