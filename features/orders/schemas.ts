import { z } from "zod";
import { objectIdSchema } from "@/shared/validation";

export const DELIVERY_STATUSES = ["pending", "dispatched", "delivered"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const updateDeliverySchema = z.object({
  id: objectIdSchema,
  deliveryStatus: z.enum(DELIVERY_STATUSES),
});
