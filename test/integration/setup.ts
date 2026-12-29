import { afterAll, beforeEach, inject } from "vitest";

// Antes de importar nada que cree el PrismaClient.
process.env.DATABASE_URL = inject("databaseUrl");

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
