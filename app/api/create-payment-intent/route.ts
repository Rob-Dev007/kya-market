import prisma from "@/server/db";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import type { productCartType } from "@/app/producto/[productId]/ProductDetails";
import { requireUser } from "@/server/guards";
import { jsonError, parseBody } from "@/server/http";
import { createPaymentIntentSchema } from "@/features/checkout/schemas";
import { getStripe, STRIPE_MIN_AMOUNT_CENTS, toCents } from "@/server/payments/stripe";
import type { z } from "zod";

type CartItemInput = z.infer<typeof createPaymentIntentSchema>["items"][number];

const CURRENCY = "usd";
const REUSABLE_INTENT_STATUSES: Stripe.PaymentIntent.Status[] = [
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
];

/**
 * Reconstruye el carrito a partir de la base de datos.
 * Los precios, nombres e imágenes del cliente se ignoran por completo.
 */
type BuildResult =
  | { ok: true; lines: productCartType[]; amount: number }
  | { ok: false; error: string };

async function buildOrderLines(items: CartItemInput[]): Promise<BuildResult> {
  const ids = [...new Set(items.map((item) => item.id))];
  const products = await prisma.product.findMany({ where: { id: { in: ids } } });
  const byId = new Map(products.map((product) => [product.id, product]));

  const lines: productCartType[] = [];
  for (const item of items) {
    const product = byId.get(item.id);
    if (!product) return { ok: false, error: `El producto ${item.id} ya no existe` };
    if (!product.inStock) return { ok: false, error: `"${product.name}" está agotado` };

    const selectedImg = product.images.find((img) => img.color === item.selectedImg.color);
    if (!selectedImg) return { ok: false, error: `El color seleccionado de "${product.name}" no está disponible` };

    lines.push({
      id: product.id,
      name: product.name,
      description: product.description,
      category: product.category,
      brand: product.brand,
      selectedImg,
      quantity: item.quantity,
      price: product.price,
    });
  }

  const amount = lines.reduce((acc, line) => acc + toCents(line.price) * line.quantity, 0);
  return { ok: true, lines, amount };
}

/**
 * Devuelve un intent reutilizable SOLO si pertenece al usuario y sigue pendiente.
 * Un id ajeno, pagado o cancelado se descarta y se crea uno nuevo.
 */
async function findReusableIntent(paymentIntentId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: { paymentIntentId, userId, status: "pending" },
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

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const { user } = auth;

  const body = await parseBody(req, createPaymentIntentSchema);
  if (body.error) return body.error;

  const built = await buildOrderLines(body.data.items);
  if (!built.ok) return jsonError(built.error, 409);
  const { lines, amount } = built;

  if (amount < STRIPE_MIN_AMOUNT_CENTS) {
    return jsonError("El monto mínimo de compra es $0.50", 400);
  }

  try {
    const stripe = getStripe();
    const existing = body.data.payment_intent_id
      ? await findReusableIntent(body.data.payment_intent_id, user.id)
      : null;

    let intent: Stripe.PaymentIntent;

    /*
     * Orden de escritura entre dos sistemas (Stripe y la base de datos):
     * se escribe primero lo que NO permite cobrar y al final lo que sí.
     * Si el segundo paso falla, el estado intermedio nunca deja cobrar
     * un monto distinto al de la orden sin que el webhook lo detecte.
     */
    if (existing) {
      // 1) La orden refleja el carrito nuevo. 2) Recién entonces Stripe cobra el monto nuevo.
      // Si (2) falla, el cliente recibe 500 y no obtiene client_secret; al reintentar se sincroniza.
      await prisma.order.update({
        where: { paymentIntentId: existing.id },
        data: { amount, products: lines },
      });
      intent = await stripe.paymentIntents.update(existing.id, { amount });
    } else {
      intent = await stripe.paymentIntents.create({
        amount,
        currency: CURRENCY,
        automatic_payment_methods: { enabled: true },
        metadata: { userId: user.id },
      });

      try {
        await prisma.order.create({
          data: {
            user: { connect: { id: user.id } },
            amount,
            currency: CURRENCY,
            status: "pending",
            deliveryStatus: "pending",
            paymentIntentId: intent.id,
            products: lines,
          },
        });
      } catch (error) {
        // Sin orden no debe existir un intent cobrable: se cancela (best effort).
        await stripe.paymentIntents.cancel(intent.id).catch((cancelError) =>
          console.error("[create-payment-intent] No se pudo cancelar intent huérfano", {
            paymentIntentId: intent.id,
            cancelError,
          })
        );
        throw error;
      }
    }

    // Solo lo que el cliente necesita: nunca el objeto completo de Stripe.
    return NextResponse.json({
      paymentIntent: { id: intent.id, client_secret: intent.client_secret },
      amount,
    });
  } catch (error) {
    console.error("[create-payment-intent]", error instanceof Error ? error.message : error);
    return jsonError("Ocurrió un error al procesar el pago", 500);
  }
}
