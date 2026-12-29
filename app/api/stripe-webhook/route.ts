import prisma from "@/server/db";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/server/payments/stripe";
import { jsonError, prismaErrorCode } from "@/server/http";
import { env } from "@/server/env";
import { fulfillPaidOrder, markOrderRefunded } from "@/features/orders/fulfillment";
import { reportError, reportIncident } from "@/server/observability";

type EventHandler = (event: Stripe.Event) => Promise<void>;

async function handlePaymentSucceeded(event: Stripe.Event) {
  const intent = event.data.object as Stripe.PaymentIntent;

  const order = await prisma.order.findUnique({
    where: { paymentIntentId: intent.id },
    select: { id: true, amount: true, status: true },
  });

  if (!order) {
    reportIncident("stripe-webhook", "Pago sin orden asociada", { paymentIntentId: intent.id });
    return;
  }

  // Se cobró algo distinto a lo registrado. Con el orden de escritura del checkout
  // (orden primero, Stripe después) esto solo ocurre si de verdad se pagó un carrito
  // desactualizado: no se marca como pagada y queda para revisión o reembolso manual.
  if (intent.amount_received !== order.amount) {
    reportIncident("stripe-webhook", "Monto cobrado distinto al de la orden", {
      orderId: order.id,
      expected: order.amount,
      received: intent.amount_received,
    });
    await prisma.order.update({ where: { id: order.id }, data: { status: "AMOUNT_MISMATCH" } });
    return;
  }

  const raw = intent.shipping?.address;
  const address = raw
    ? {
        city: raw.city ?? "",
        country: raw.country ?? "",
        state: raw.state ?? "",
        line1: raw.line1 ?? "",
        line2: raw.line2 ?? undefined,
        postal_code: raw.postal_code ?? "",
      }
    : undefined;

  const result = await fulfillPaidOrder(order.id, address);
  if (result.status !== "out-of-stock") return;

  // Se cobró pero otro comprador se llevó las últimas unidades. Primero se
  // reembolsa y luego se marca: si marcar falla, el reintento de Stripe
  // vuelve aquí y la clave de idempotencia evita un segundo reembolso.
  reportIncident(
    "stripe-webhook",
    "Sin stock al confirmar el pago: se reembolsa",
    { orderId: order.id, skus: result.skus },
    "warning"
  );
  await refundOnce(intent.id);
  await markOrderRefunded(order.id);
}

async function refundOnce(paymentIntentId: string) {
  try {
    await getStripe().refunds.create(
      { payment_intent: paymentIntentId, reason: "requested_by_customer" },
      { idempotencyKey: `refund-out-of-stock-${paymentIntentId}` }
    );
  } catch (error) {
    // Ya reembolsado (p. ej. reintento pasadas 24 h, cuando la clave caduca): no es un error.
    if ((error as { code?: string }).code === "charge_already_refunded") return;
    throw error;
  }
}

/**
 * Tiempo tras el cual un evento en "processing" se considera abandonado
 * (la función murió por timeout o crash) y otra entrega puede reclamarlo.
 * Debe superar el timeout máximo de la función serverless.
 */
const LEASE_MS = 5 * 60 * 1000;

type ClaimResult = "claimed" | "done" | "busy";

/**
 * Reclama un evento de forma atómica:
 *  - primera entrega → lo crea en "processing" (el índice único resuelve la concurrencia)
 *  - ya "done"       → duplicado, se ignora
 *  - "processing" con lease vencido → se reclama con un update condicional
 */
async function claimEvent(event: Stripe.Event): Promise<ClaimResult> {
  try {
    await prisma.processedEvent.create({ data: { eventId: event.id, type: event.type } });
    return "claimed";
  } catch (error) {
    if (prismaErrorCode(error) !== "P2002") throw error;
  }

  const now = new Date();
  const { count } = await prisma.processedEvent.updateMany({
    where: { eventId: event.id, status: "processing", lockedAt: { lt: new Date(now.getTime() - LEASE_MS) } },
    data: { lockedAt: now },
  });
  if (count === 1) return "claimed";

  const existing = await prisma.processedEvent.findUnique({
    where: { eventId: event.id },
    select: { status: true },
  });
  return existing?.status === "done" ? "done" : "busy";
}

const handlers: Partial<Record<Stripe.Event.Type, EventHandler>> = {
  "payment_intent.succeeded": handlePaymentSucceeded,
};

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return jsonError("Firma ausente", 400);
  const secret = env().STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;
  try {
    // El body crudo es imprescindible para verificar la firma.
    event = getStripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch (error) {
    // Solo consola: cualquiera puede enviar firmas falsas y agotaría la cuota de Sentry.
    console.error("[stripe-webhook] Firma inválida", error instanceof Error ? error.message : error);
    return jsonError("Firma inválida", 400);
  }

  const handler = handlers[event.type];
  if (!handler) return NextResponse.json({ received: true, ignored: event.type });

  const claim = await claimEvent(event);
  if (claim === "done") return NextResponse.json({ received: true, duplicate: true });
  // Otra ejecución lo está procesando ahora: 409 hace que Stripe reintente más tarde.
  if (claim === "busy") return jsonError("Evento en proceso", 409);

  try {
    await handler(event);
  } catch (error) {
    // Se libera el lease para que el reintento de Stripe pueda reclamarlo de inmediato.
    await prisma.processedEvent
      .update({ where: { eventId: event.id }, data: { lockedAt: new Date(0) } })
      .catch(() => undefined);
    reportError("stripe-webhook", error, { eventId: event.id, type: event.type });
    return jsonError("Error procesando el evento", 500);
  }

  await prisma.processedEvent.update({
    where: { eventId: event.id },
    data: { status: "done", processedAt: new Date() },
  });

  return NextResponse.json({ received: true });
}
