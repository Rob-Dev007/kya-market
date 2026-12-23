import { z } from "zod";

/** ObjectId de MongoDB: 24 caracteres hexadecimales. */
export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "ID inválido");

export const isObjectId = (value: unknown): value is string =>
  objectIdSchema.safeParse(value).success;

/* ------------------------------ Checkout ------------------------------ */

/**
 * El cliente solo indica QUÉ quiere y CUÁNTO. Precio, nombre e imagen
 * se resuelven siempre en el servidor a partir de la base de datos.
 */
export const cartItemSchema = z.object({
  id: objectIdSchema,
  quantity: z.number().int().min(1).max(99),
  selectedImg: z.object({ color: z.string().trim().min(1).max(50) }),
});

export const createPaymentIntentSchema = z.object({
  items: z.array(cartItemSchema).min(1).max(50),
  payment_intent_id: z.string().startsWith("pi_").max(255).nullish(),
});

/* ------------------------------- Usuarios ------------------------------ */

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  // Primero normalizar, después validar el formato.
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  // bcrypt ignora todo lo que pase de 72 bytes.
  password: z.string().min(8).max(72),
});

/* ------------------------------- Reviews ------------------------------- */

export const ratingSchema = z.object({
  productId: objectIdSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(500),
});

/* ------------------------------ Productos ------------------------------ */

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

/* -------------------------------- Órdenes ------------------------------ */

export const DELIVERY_STATUSES = ["pending", "dispatched", "delivered"] as const;

export const updateDeliverySchema = z.object({
  id: objectIdSchema,
  deliveryStatus: z.enum(DELIVERY_STATUSES),
});
