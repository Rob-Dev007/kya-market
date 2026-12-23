/**
 * Índices de MongoDB que Prisma no puede declarar en el schema.
 * Idempotente: se puede ejecutar en cada despliegue.
 *
 *   npm run db:indexes
 *
 * Requiere DATABASE_URL en el entorno.
 */
import { PrismaClient } from "@prisma/client";

const RETENTION_DAYS = 30;
const prisma = new PrismaClient();

try {
  // TTL sobre processedAt: MongoDB borra solo los eventos ya terminados ("done").
  // Los que siguen en "processing" no tienen processedAt y nunca expiran,
  // así un evento interrumpido no se pierde antes de reprocesarse.
  await prisma.$runCommandRaw({
    createIndexes: "ProcessedEvent",
    indexes: [
      {
        key: { processedAt: 1 },
        name: "processedAt_ttl",
        expireAfterSeconds: RETENTION_DAYS * 24 * 60 * 60,
      },
    ],
  });
  console.log(`✔ ProcessedEvent: TTL de ${RETENTION_DAYS} días sobre processedAt`);
} catch (error) {
  console.error("✖ No se pudieron crear los índices:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
