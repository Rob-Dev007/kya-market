import prisma from "@/libs/prismadb";
import { isObjectId } from "@/libs/validation";
import { publicUserSelect } from "@/types";

export default async function getProductById(productId: string){
    // Un ID mal formado haría fallar a Prisma: se trata como "no existe".
    if(!isObjectId(productId)) return null;

    return prisma.product.findUnique({
        where: { id: productId },
        include: {
            reviews: {
                include: { user: { select: publicUserSelect } },
                orderBy: { createdData: 'desc' }
            }
        }
    });
}
