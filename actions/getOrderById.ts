import prisma from "@/libs/prismadb";
import { isObjectId } from "@/libs/validation";

export default async function getOrderById(orderId: string) {
    if (!isObjectId(orderId)) return null;

    return prisma.order.findUnique({
        where: { id: orderId }
    });
}
