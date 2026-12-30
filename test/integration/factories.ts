import type { OrderLine } from "@prisma/client";
import prisma from "@/server/db";
import { buildSku } from "@/features/catalog/variants";

let sequence = 0;
const next = () => ++sequence;

export async function createUser() {
  return prisma.user.create({ data: { name: "Cliente", email: `cliente-${next()}@test.local` } });
}

interface ProductOptions {
  priceCents?: number;
  /** Stock por color. Sin variantes = producto sin migrar (legacy). */
  stock?: Record<string, number>;
  legacyColors?: string[];
  inStock?: boolean;
}

export async function createProduct({ priceCents = 1999, stock, legacyColors = ["Negro"], inStock }: ProductOptions = {}) {
  const colors = stock ? Object.keys(stock) : legacyColors;
  const product = await prisma.product.create({
    data: {
      name: `Producto ${next()}`,
      description: "Descripción",
      price: priceCents / 100,
      priceCents,
      brand: "Marca",
      category: "Phone",
      inStock: inStock ?? (stock ? Object.values(stock).some((units) => units > 0) : true),
      images: colors.map((color) => ({ color, colorCode: "#000000", image: `https://img.test/${color}.png` })),
    },
  });

  if (stock) {
    for (const [color, units] of Object.entries(stock)) {
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: buildSku(product.id, color),
          color,
          colorCode: "#000000",
          image: `https://img.test/${color}.png`,
          stock: units,
        },
      });
    }
  }

  return prisma.product.findUniqueOrThrow({ where: { id: product.id }, include: { variants: true } });
}

type ProductWithVariants = Awaited<ReturnType<typeof createProduct>>;

export function lineFor(product: ProductWithVariants, color: string, quantity: number): OrderLine {
  const variant = product.variants.find((candidate) => candidate.color === color) ?? null;
  return {
    productId: product.id,
    variantId: variant?.id ?? null,
    sku: variant?.sku ?? null,
    name: product.name,
    brand: product.brand,
    category: product.category,
    color,
    colorCode: "#000000",
    image: `https://img.test/${color}.png`,
    quantity,
    unitPriceCents: product.priceCents ?? 0,
  };
}

export async function createPendingOrder(userId: string, items: OrderLine[]) {
  return prisma.order.create({
    data: {
      userId,
      amount: items.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0),
      currency: "usd",
      status: "PENDING",
      paymentIntentId: `pi_test_${next()}`,
      products: [],
      items,
    },
  });
}

export const variantStock = async (productId: string, color: string) =>
  (await prisma.productVariant.findUniqueOrThrow({ where: { productId_color: { productId, color } } })).stock;
