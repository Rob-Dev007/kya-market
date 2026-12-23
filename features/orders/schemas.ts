import { z } from "zod";
import { objectIdSchema } from "@/shared/validation";

import { DeliveryStatus } from "@prisma/client";

export const updateDeliverySchema = z.object({
  id: objectIdSchema,
  deliveryStatus: z.enum(DeliveryStatus),
});
