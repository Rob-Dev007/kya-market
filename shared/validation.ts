import { z } from "zod";

/** ObjectId de MongoDB: 24 caracteres hexadecimales. */
export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "ID inválido");

export const isObjectId = (value: unknown): value is string =>
  objectIdSchema.safeParse(value).success;
