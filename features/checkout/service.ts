import "server-only";
import type Stripe from "stripe";
import prisma from "@/server/db";
import { getStripe, STRIPE_MIN_AMOUNT_CENTS } from "@/server/payments/stripe";
import type { OrderLine, productCartType } from "@prisma/client";
import type { CartItemInput } from "./schemas";
import { productPriceCents } from "@/features/catalog/price";
import { isVariantAvailable, resolveVariants } from "@/features/catalog/variants";
import { reportError } from "@/server/observability";

const CURRENCY = "usd";
const REUSABLE_INTENT_STATUSES: Stripe.PaymentIntent.Status[] = [
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
];

/** Error de negocio del checkout (carrito inválido, monto mínimo…). Su mensaje es seguro para el cliente. */
export class CheckoutError extends Error {}

/**
 * Reconstruye el carrito a partir de la base de datos.
 * Los precios, nombres e imágenes del cliente se ignoran por completo.
 *
 * El stock se comprueba aquí para avisar pronto, pero no se reserva: el
 * descuento atómico ocurre en el webhook al confirmarse el pago.
 */
export async function buildOrderLines(
  items: CartItemInput[]
): Promise<{ lines: productCartType[]; orderItems: OrderLine[]; amount: number }> {
  const ids = [...new Set(items.map((item) => item.id))];
  const products = await prisma.product.findMany({ where: { id: { in: ids } }, include: { variants: true } });
  const byId = new Map(products.map((product) => [product.id, product]));

  // Cantidad pedida por producto+color: un cliente manipulado podría repetir
  // la misma línea para esquivar la comprobación de stock.
  const requested = new Map<string, number>();
  for (const item of items) {
    const key = `${item.id}:${item.selectedImg.color}`;
    requested.set(key, (requested.get(key) ?? 0) + item.quantity);
  }

  let amount = 0;
  const orderItems: OrderLine[] = [];
  const lines: productCartType[] = items.map((item) => {
    const product = byId.get(item.id);
    if (!product) throw new CheckoutError(`El producto ${item.id} ya no existe`);

    const color = item.selectedImg.color;
    const variant = resolveVariants(product).find((candidate) => candidate.color === color);
    if (!variant) throw new CheckoutError(`El color seleccionado de "${product.name}" no está disponible`);
    if (!isVariantAvailable(variant)) throw new CheckoutError(`"${product.name}" está agotado en ${color}`);

    const quantity = requested.get(`${item.id}:${color}`) ?? item.quantity;
    if (variant.stock !== null && quantity > variant.stock) {
      throw new CheckoutError(`Solo quedan ${variant.stock} unidades de "${product.name}" en ${color}`);
    }

    const selectedImg = { color: variant.color, colorCode: variant.colorCode, image: variant.image };
    const unitPriceCents = productPriceCents(product);
    amount += unitPriceCents * item.quantity;

    orderItems.push({
      productId: product.id,
      variantId: variant.id,
      sku: variant.sku,
      name: product.name,
      brand: product.brand,
      category: product.category,
      ...selectedImg,
      quantity: item.quantity,
      unitPriceCents,
    });

    return {
      id: product.id,
      name: product.name,
      description: product.description,
      category: product.category,
      brand: product.brand,
      selectedImg,
      quantity: item.quantity,
      price: product.price, // snapshot legacy en dólares: lo reemplaza Order.items
    };
  });

  return { lines, orderItems, amount };
}

/**
 * Devuelve un intent reutilizable SOLO si pertenece al usuario y sigue pendiente.
 * Un id ajeno, pagado o cancelado se descarta y se crea uno nuevo.
 */
async function findReusableIntent(paymentIntentId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: { paymentIntentId, userId, status: "PENDING" },
    select: { id: true },
  });
  if (!order) return null;

  try {
    const intent = await getStripe().paymentIntents.retrieve(paymentIntentId);
    if (intent.metadata.userId !== userId) return null;
    if (!REUSABLE_INTENT_STATUSES.includes(intent.status)) return null;
    return intent;
  } catch {
    return null;
  }
}

interface PrepareCheckoutInput {
  userId: string;
  items: CartItemInput[];
  paymentIntentId?: string | null;
}

/**
 * Crea o actualiza el PaymentIntent y su orden pendiente.
 *
 * Orden de escritura entre dos sistemas (Stripe y la base de datos):
 * se escribe primero lo que NO permite cobrar y al final lo que sí.
 * Si el segundo paso falla, el estado intermedio nunca deja cobrar un
 * monto distinto al de la orden sin que el webhook lo detecte.
 */
export async function prepareCheckout({ userId, items, paymentIntentId }: PrepareCheckoutInput) {
  const { lines, orderItems, amount } = await buildOrderLines(items);
  if (amount < STRIPE_MIN_AMOUNT_CENTS) throw new CheckoutError("El monto mínimo de compra es $0.50");

  const stripe = getStripe();
  const existing = paymentIntentId ? await findReusableIntent(paymentIntentId, userId) : null;

  let intent: Stripe.PaymentIntent;

  if (existing) {
    // 1) La orden refleja el carrito nuevo. 2) Recién entonces Stripe cobra el monto nuevo.
    // Si (2) falla, el cliente no obtiene client_secret; al reintentar se sincroniza.
    await prisma.order.update({
      where: { paymentIntentId: existing.id },
      data: { amount, products: lines, items: orderItems },
    });
    intent = await stripe.paymentIntents.update(existing.id, { amount });
  } else {
    intent = await stripe.paymentIntents.create({
      amount,
      currency: CURRENCY,
      automatic_payment_methods: { enabled: true },
      metadata: { userId },
    });

    try {
      await prisma.order.create({
        data: {
          user: { connect: { id: userId } },
          amount,
          currency: CURRENCY,
          status: "PENDING",
          deliveryStatus: "PENDING",
          paymentIntentId: intent.id,
          products: lines,
          items: orderItems,
        },
      });
    } catch (error) {
      // Sin orden no debe existir un intent cobrable: se cancela (best effort).
      await stripe.paymentIntents.cancel(intent.id).catch((cancelError) =>
        reportError("checkout", cancelError, { reason: "No se pudo cancelar un intent huérfano", paymentIntentId: intent.id })
      );
      throw error;
    }
  }

  // Solo lo que el cliente necesita: nunca el objeto completo de Stripe.
  return { paymentIntent: { id: intent.id, client_secret: intent.client_secret }, amount };
}
