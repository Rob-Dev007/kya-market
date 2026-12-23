/**
 * Backfill de la Fase 2 (modelo de dominio). Completa los datos anteriores
 * a los campos nuevos; el código ya los lee de forma tolerante, así que
 * la app funciona antes, durante y después de ejecutarlo.
 *
 *   1. Product.priceCents       ← round(price * 100)
 *   2. ProductVariant           ← una por color de Product.images
 *                                 (stock = --default-stock si inStock, si no 0)
 *   3. Order.items              ← Order.products (precio en centavos, enlazado
 *                                 a la variante si existe)
 *
 * Uso:
 *   node scripts/migrate-fase-2.mjs                          → dry-run: solo informa
 *   node scripts/migrate-fase-2.mjs --apply --default-stock 10
 *
 * - Idempotente: cada paso solo toca documentos a los que les falta el dato,
 *   y cada escritura lo vuelve a comprobar (no pisa lo que escriba la app
 *   mientras corre). Ejecutarlo antes del despliegue y otra vez después,
 *   para cubrir lo que el código anterior haya creado entre medias.
 * - Antes: `npx prisma db push` (crea la colección e índices de ProductVariant)
 *   y `node scripts/check-enum-values.mjs`.
 * - Requiere DATABASE_URL. Haz un backup antes de usar --apply.
 */
import { PrismaClient } from "@prisma/client";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const stockArg = args.includes("--default-stock") ? args[args.indexOf("--default-stock") + 1] : undefined;
const defaultStock = stockArg === undefined ? undefined : Number(stockArg);

if (defaultStock !== undefined && !(Number.isInteger(defaultStock) && defaultStock >= 0 && defaultStock <= 100_000)) {
  console.error("✖ --default-stock debe ser un entero entre 0 y 100000");
  process.exit(1);
}

// Misma regla que buildSku() en features/catalog/variants.ts.
function buildSku(productId, color) {
  const slug = color
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${productId}-${slug || "VAR"}`;
}

const toCents = (dollars) => Math.round(dollars * 100);
const oid = (id) => ({ $oid: id });
const missing = (field) => ({ $or: [{ [field]: { $exists: false } }, { [field]: null }, { [field]: { $size: 0 } }] });
const missingScalar = (field) => ({ $or: [{ [field]: { $exists: false } }, { [field]: null }] });

const MISSING_STOCK = "falta --default-stock N (stock por color de los productos con inStock=true)";
const prisma = new PrismaClient();
const warnings = [];
const mode = apply ? "APPLY" : "DRY-RUN";

/** update con filtro crudo: la condición "falta el dato" se evalúa en el servidor. */
async function guardedUpdate(collection, id, condition, set) {
  const result = await prisma.$runCommandRaw({
    update: collection,
    updates: [{ q: { $and: [{ _id: oid(id) }, condition] }, u: { $set: set } }],
  });
  return result.nModified ?? 0;
}

async function backfillPriceCents() {
  const products = await prisma.product.findMany({ select: { id: true, price: true, priceCents: true } });
  const pending = products.filter((product) => product.priceCents === null);
  console.log(`\n[1/3] priceCents: ${pending.length} de ${products.length} productos sin migrar`);

  let updated = 0;
  for (const product of pending) {
    if (!Number.isFinite(product.price) || product.price < 0) {
      warnings.push(`Producto ${product.id}: price inválido (${product.price}), se omite`);
      continue;
    }
    if (apply) updated += await guardedUpdate("Product", product.id, missingScalar("priceCents"), { priceCents: toCents(product.price) });
  }
  if (apply) console.log(`      actualizados: ${updated}`);
}

async function backfillVariants() {
  const products = await prisma.product.findMany({
    where: { variants: { none: {} } },
    select: { id: true, name: true, inStock: true, images: true },
  });
  console.log(`\n[2/3] variantes: ${products.length} productos sin variantes`);
  if (products.length === 0) return;

  if (defaultStock === undefined) console.log(`      ${MISSING_STOCK}; el dry-run asume 0`);
  const stockFor = (inStock) => (inStock ? defaultStock ?? 0 : 0);

  let created = 0;
  for (const product of products) {
    if (product.images.length === 0) {
      warnings.push(`Producto ${product.id} ("${product.name}") sin imágenes: queda sin variantes y no se puede comprar`);
      continue;
    }

    // Colores repetidos violarían @@unique([productId, color]) y el SKU único: se conserva el primero.
    const seenColors = new Set();
    const seenSkus = new Set();
    const variants = [];
    for (const image of product.images) {
      const sku = buildSku(product.id, image.color);
      if (seenColors.has(image.color) || seenSkus.has(sku)) {
        warnings.push(`Producto ${product.id}: color "${image.color}" repetido, se omite`);
        continue;
      }
      seenColors.add(image.color);
      seenSkus.add(sku);
      variants.push({ productId: product.id, sku, ...image, stock: stockFor(product.inStock) });
    }

    console.log(`      ${product.id} "${product.name}": ${variants.map((v) => `${v.color}=${v.stock}`).join(", ")}`);
    if (!apply) continue;

    try {
      const result = await prisma.productVariant.createMany({ data: variants });
      created += result.count;
    } catch (error) {
      // P2002: la app creó variantes mientras corría el script. Se respetan las suyas.
      if (error?.code !== "P2002") throw error;
      warnings.push(`Producto ${product.id}: ya tenía variantes al escribir, se omite`);
    }
  }
  if (apply) console.log(`      variantes creadas: ${created}`);
}

async function backfillOrderItems() {
  const orders = await prisma.order.findMany({
    select: { id: true, status: true, items: true, products: true },
  });
  const pending = orders.filter((order) => order.items.length === 0 && order.products.length > 0);
  const pendingUnpaid = pending.filter((order) => order.status === "PENDING").length;
  console.log(`\n[3/3] Order.items: ${pending.length} de ${orders.length} órdenes sin migrar (${pendingUnpaid} PENDING)`);
  if (pending.length === 0) return;

  // Enlazar con la variante permite que una orden PENDING antigua descuente stock si se paga después.
  const productIds = [...new Set(pending.flatMap((order) => order.products.map((p) => p.id)))];
  const variants = await prisma.productVariant.findMany({
    where: { productId: { in: productIds } },
    select: { id: true, sku: true, productId: true, color: true },
  });
  const variantByKey = new Map(variants.map((v) => [`${v.productId}:${v.color}`, v]));

  let updated = 0;
  for (const order of pending) {
    const items = order.products.map((product) => {
      const variant = variantByKey.get(`${product.id}:${product.selectedImg.color}`);
      return {
        productId: oid(product.id),
        variantId: variant ? oid(variant.id) : null,
        sku: variant?.sku ?? null,
        name: product.name,
        brand: product.brand,
        category: product.category,
        color: product.selectedImg.color,
        colorCode: product.selectedImg.colorCode,
        image: product.selectedImg.image,
        quantity: product.quantity,
        unitPriceCents: toCents(product.price),
      };
    });
    if (apply) updated += await guardedUpdate("Order", order.id, missing("items"), { items });
  }
  if (apply) console.log(`      actualizadas: ${updated}`);
}

try {
  console.log(`migrate-fase-2 · ${mode}${defaultStock !== undefined ? ` · default-stock=${defaultStock}` : ""}`);
  // Se valida antes de escribir nada: abortar en el paso 2 dejaría el 1 aplicado.
  if (apply && defaultStock === undefined && (await prisma.product.count({ where: { variants: { none: {} } } })) > 0) {
    throw new Error(MISSING_STOCK);
  }
  await backfillPriceCents();
  await backfillVariants();
  await backfillOrderItems();

  if (warnings.length > 0) {
    console.warn(`\n⚠ ${warnings.length} aviso(s):`);
    for (const warning of warnings) console.warn(`  - ${warning}`);
  }
  console.log(apply ? "\n✔ Migración aplicada. Es seguro volver a ejecutarla." : "\nDry-run: no se escribió nada. Repite con --apply --default-stock N.");
} catch (error) {
  console.error("\n✖", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
