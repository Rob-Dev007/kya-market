import { z } from "zod";
import { objectIdSchema } from "@/shared/validation";

const cloudinaryUrlSchema = z
  .url()
  .refine((value) => new URL(value).hostname === "res.cloudinary.com", {
    message: "Solo se permiten imágenes de Cloudinary",
  });

export const productImageSchema = z.object({
  color: z.string().trim().min(1).max(50),
  colorCode: z.string().trim().min(1).max(20),
  image: cloudinaryUrlSchema,
});

export const stockSchema = z.coerce.number().int().min(0).max(100_000);

export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(5000),
  price: z.coerce.number().positive().max(1_000_000),
  brand: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(100),
  // Una variante por color, con su imagen y su stock inicial.
  variants: z
    .array(productImageSchema.extend({ stock: stockSchema }))
    .min(1)
    .max(10)
    .refine((variants) => new Set(variants.map((v) => v.color.toLowerCase())).size === variants.length, {
      message: "Hay colores repetidos",
    }),
});

export const setVariantStockSchema = z.object({
  variantId: objectIdSchema,
  stock: stockSchema,
  /** Stock que el admin estaba viendo: si cambió (p. ej. por una venta), no se sobrescribe. */
  expectedStock: stockSchema,
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
