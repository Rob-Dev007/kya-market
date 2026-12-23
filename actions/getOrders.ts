import prisma from "@/libs/prismadb";
import { adminUserSelect } from "@/types";

export default async function getOrders(){
    try{
        return await prisma.order.findMany({
            include: { user: { select: adminUserSelect } },
            orderBy: { createDate: 'desc' }
        });
    }catch(error){
        console.error("[getOrders]", error);
        return [];
    }
}
