import { afterAll, beforeEach, inject } from "vitest";
import { assertTestDatabase } from "./guard";

// Antes de importar nada que cree el PrismaClient. Aborta si no es la base
// efímera: el beforeEach de abajo vacía todas las colecciones.
process.env.DATABASE_URL = assertTestDatabase(inject("databaseUrl"));

const { default: prisma } = await import("@/server/db");

beforeEach(async () => {
  // Hijos antes que padres: las relaciones no tienen borrado en cascada en todas partes.
  await prisma.review.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.processedEvent.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
