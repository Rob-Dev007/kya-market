/**
 * Elimina reviews duplicadas (mismo userId + productId) conservando la más antigua.
 * Es requisito para crear el índice único @@unique([userId, productId]).
 *
 *   node scripts/dedupe-reviews.mjs           → solo muestra lo que borraría (dry-run)
 *   node scripts/dedupe-reviews.mjs --apply   → borra los duplicados
 *
 * Requiere DATABASE_URL en el entorno. Haz un backup antes de usar --apply.
 */
import { PrismaClient } from "@prisma/client";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

try {
  const reviews = await prisma.review.findMany({
    select: { id: true, userId: true, productId: true, createdData: true },
    orderBy: { createdData: "asc" },
  });

  const seen = new Set();
  const duplicates = [];
  for (const review of reviews) {
    const key = `${review.userId}:${review.productId}`;
    if (seen.has(key)) duplicates.push(review);
    else seen.add(key);
  }

  console.log(`Reviews: ${reviews.length} · Duplicadas: ${duplicates.length}`);
  for (const d of duplicates) console.log(`  - ${d.id} (user ${d.userId}, product ${d.productId})`);

  if (duplicates.length === 0) {
    console.log("Nada que hacer. Ya puedes ejecutar `npx prisma db push`.");
  } else if (!apply) {
    console.log("Dry-run: no se borró nada. Repite con --apply para eliminarlas.");
  } else {
    const { count } = await prisma.review.deleteMany({ where: { id: { in: duplicates.map((d) => d.id) } } });
    console.log(`Eliminadas ${count}. Ya puedes ejecutar \`npx prisma db push\`.`);
  }
} finally {
  await prisma.$disconnect();
}
