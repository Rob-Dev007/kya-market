import "server-only";

import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { getServerSession } from "next-auth";
import  prisma from "@/server/db";

export async function getSession(){
    return await getServerSession(authOptions);
}

export async function getCurrentUser(){
    try {
        const session = await getSession();

        if(!session?.user?.email){
            return null;
        }

        const currentUser = await prisma.user.findUnique({
            where: {
                email: session?.user?.email,
            },
            include:{
                orders: true
            },
        });

        if(!currentUser){
            return null;
        } 

        return{
            id: currentUser.id,
            name: currentUser.name,
            email: currentUser.email,
            image: currentUser.image,
            role: currentUser.role, 
            orders: currentUser.orders,
            createdAt: currentUser.createdAt.toISOString(),
            updateAt: currentUser.updateAt.toISOString(),
            emailVerified: currentUser.emailVerified?.toISOString() || null,
        }
    } catch (error) {
        console.log(error);
    }
}