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

export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(5000),
  price: z.coerce.number().positive().max(1_000_000),
  brand: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(100),
  inStock: z.boolean(),
  images: z.array(productImageSchema).min(1).max(10),
});

export const updateStockSchema = z.object({
  id: objectIdSchema,
  inStock: z.boolean(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
