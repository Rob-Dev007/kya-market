import prisma from "@/server/db";

export default async function getUsers(){
    // Nunca seleccionar hashedPassword.
    return prisma.user.findMany({
        select: { id: true, name: true, email: true, role: true, createdAt: true }
    });
}
