import { z } from "zod";
import { objectIdSchema } from "@/shared/validation";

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

export type CartItemInput = z.infer<typeof cartItemSchema>;
