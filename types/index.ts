import { User } from "@prisma/client"

export type SafeUser = Omit<User, "createdAt" | "updateAt" | "emailVerified" | "hashedPassword"> & {
    createdAt : string,
    updateAt : string,
    emailVerified : string | null,
    role: 'USER' | 'ADMIN'; 
} | null;

/**
 * Datos de usuario que pueden llegar a un componente cliente.
 * Úsalos siempre con un `select` explícito en Prisma: nunca `include: { user: true }`.
 */
export const publicUserSelect = { id: true, name: true, image: true } as const;
export type PublicUser = Pick<User, "id" | "name" | "image">;

/** Solo para vistas de admin: añade el email del cliente. */
export const adminUserSelect = { id: true, name: true, email: true } as const;
export type AdminUser = Pick<User, "id" | "name" | "email">;
