/**
 * Verificación previa al despliegue de los enums OrderStatus y DeliveryStatus.
 *
 * Prisma falla al leer un documento cuyo valor no exista en el enum. Este
 * script (solo lectura) busca valores inesperados en la colección Order.
 * Si encuentra alguno, corrígelo antes de desplegar.
 *
 *   node scripts/check-enum-values.mjs     (requiere DATABASE_URL)
 */
import { PrismaClient } from "@prisma/client";

// Deben coincidir con los @map de prisma/schema.prisma.
const EXPECTED = {
  status: { values: ["pending", "complete", "amount_mismatch", "refunded"], required: true },
  deliveryStatus: { values: ["pending", "dispatched", "delivered"], required: false },
};

const prisma = new PrismaClient();
let problems = 0;

try {
  for (const [field, { values, required }] of Object.entries(EXPECTED)) {
    const { values: found } = await prisma.$runCommandRaw({ distinct: "Order", key: field });
    const unexpected = found.filter((value) => value !== null && !values.includes(value));

    for (const value of unexpected) {
      const { n } = await prisma.$runCommandRaw({ count: "Order", query: { [field]: value } });
      console.error(`✖ Order.${field} = ${JSON.stringify(value)} en ${n} documento(s)`);
      problems += n;
    }

    if (required) {
      const { n } = await prisma.$runCommandRaw({
        count: "Order",
        query: { $or: [{ [field]: { $exists: false } }, { [field]: null }] },
      });
      if (n > 0) {
        console.error(`✖ Order.${field} ausente o null en ${n} documento(s)`);
        problems += n;
      }
    }
  }

  if (problems === 0) console.log("✔ Todos los valores de OrderStatus y DeliveryStatus son válidos");
  else console.error(`\n${problems} documento(s) a corregir antes de desplegar.`);
  process.exitCode = problems === 0 ? 0 : 1;
} finally {
  await prisma.$disconnect();
}
