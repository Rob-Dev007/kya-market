import { z } from "zod";
import { objectIdSchema } from "@/shared/validation";

export const ratingSchema = z.object({
  productId: objectIdSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(500),
});

export type RatingInput = z.infer<typeof ratingSchema>;
