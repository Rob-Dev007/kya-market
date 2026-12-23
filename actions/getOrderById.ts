import prisma from "@/server/db";
import { isObjectId } from "@/server/validation";

export default async function getOrderById(orderId: string) {
    if (!isObjectId(orderId)) return null;

    return prisma.order.findUnique({
        where: { id: orderId }
    });
}
