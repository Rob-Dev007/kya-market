import prisma from "@/libs/prismadb";

export default async function getUsers(){
    // Nunca seleccionar hashedPassword.
    return prisma.user.findMany({
        select: { id: true, name: true, email: true, role: true, createdAt: true }
    });
}
