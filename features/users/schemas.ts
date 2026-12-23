import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  // Primero normalizar, después validar el formato.
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  // bcrypt ignora todo lo que pase de 72 bytes.
  password: z.string().min(8).max(72),
});

export type RegisterInput = z.infer<typeof registerSchema>;
