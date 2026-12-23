import prisma from "@/libs/prismadb";
import { publicUserSelect } from "@/types";

export default async function getOrdersByUsersId(userId: string){
    return prisma.order.findMany({
        include: { user: { select: publicUserSelect } },
        orderBy: { createDate: 'desc' },
        where: { userId }
    });
}
