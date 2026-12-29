import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import prisma from "@/server/db";
import { createPendingOrder, createProduct, createUser, lineFor, variantStock } from "@/test/integration/factories";

const stripe = {
  webhooks: { constructEvent: vi.fn() },
  refunds: { create: vi.fn() },
};
vi.mock("@/server/payments/stripe", () => ({ getStripe: () => stripe }));
vi.mock("@/server/env", () => ({ env: () => ({ STRIPE_WEBHOOK_SECRET: "whsec_test" }) }));

const { POST } = await import("./route");

let eventSeq = 0;
function paymentSucceeded(paymentIntentId: string, amountReceived: number): Stripe.Event {
  return {
    id: `evt_${++eventSeq}`,
    type: "payment_intent.succeeded",
    data: { object: { id: paymentIntentId, amount_received: amountReceived, shipping: null } },
  } as unknown as Stripe.Event;
}

const deliver = (event: Stripe.Event, signature = "t=1,v1=firma") => {
  stripe.webhooks.constructEvent.mockReturnValue(event);
  return POST(new Request("http://localhost/api/stripe-webhook", { method: "POST", headers: { "stripe-signature": signature }, body: "{}" }));
};

async function paidScenario(stock: number, quantity = 1) {
  const user = await createUser();
  const product = await createProduct({ stock: { Negro: stock } });
  const order = await createPendingOrder(user.id, [lineFor(product, "Negro", quantity)]);
  return { product, order };
}

const statusOf = async (orderId: string) => (await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status;

describe("POST /api/stripe-webhook", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it("rechaza peticiones sin firma o con firma inválida", async () => {
    const unsigned = await POST(new Request("http://localhost/api/stripe-webhook", { method: "POST", body: "{}" }));
    expect(unsigned.status).toBe(400);

    stripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error("No signatures found");
    });
    const forged = await POST(new Request("http://localhost/x", { method: "POST", headers: { "stripe-signature": "x" }, body: "{}" }));
    expect(forged.status).toBe(400);
  });

  it("confirma el pago y descuenta el stock una sola vez aunque Stripe reenvíe el evento", async () => {
    const { product, order } = await paidScenario(5, 2);
    const event = paymentSucceeded(order.paymentIntentId, order.amount);

    expect((await deliver(event)).status).toBe(200);
    const duplicate = await deliver(event);

    expect(await duplicate.json()).toMatchObject({ duplicate: true });
    expect(await statusOf(order.id)).toBe("PAID");
    expect(await variantStock(product.id, "Negro")).toBe(3);
  });

  it("no marca como pagada una orden cobrada por otro monto", async () => {
    const { product, order } = await paidScenario(5);

    await deliver(paymentSucceeded(order.paymentIntentId, order.amount - 1));

    expect(await statusOf(order.id)).toBe("AMOUNT_MISMATCH");
    expect(await variantStock(product.id, "Negro")).toBe(5);
  });

  it("sin stock reembolsa con clave de idempotencia y marca REFUNDED", async () => {
    const { order } = await paidScenario(1, 2);

    expect((await deliver(paymentSucceeded(order.paymentIntentId, order.amount))).status).toBe(200);

    expect(stripe.refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ payment_intent: order.paymentIntentId }),
      { idempotencyKey: `refund-out-of-stock-${order.paymentIntentId}` }
    );
    expect(await statusOf(order.id)).toBe("REFUNDED");
  });

  it("si el reembolso falla responde 500, libera el evento y el reintento lo completa", async () => {
    const { order } = await paidScenario(0);
    const event = paymentSucceeded(order.paymentIntentId, order.amount);

    stripe.refunds.create.mockRejectedValueOnce(new Error("Stripe caído"));
    expect((await deliver(event)).status).toBe(500);
    expect(await statusOf(order.id)).toBe("PENDING");

    stripe.refunds.create.mockResolvedValueOnce({});
    expect((await deliver(event)).status).toBe(200);
    expect(await statusOf(order.id)).toBe("REFUNDED");
  });

  it("considera ya reembolsado un charge_already_refunded", async () => {
    const { order } = await paidScenario(0);
    stripe.refunds.create.mockRejectedValueOnce(Object.assign(new Error("ya"), { code: "charge_already_refunded" }));

    expect((await deliver(paymentSucceeded(order.paymentIntentId, order.amount))).status).toBe(200);
    expect(await statusOf(order.id)).toBe("REFUNDED");
  });

  it("ignora los tipos de evento que no maneja", async () => {
    const response = await deliver({ id: "evt_x", type: "charge.updated", data: { object: {} } } as unknown as Stripe.Event);
    expect(await response.json()).toMatchObject({ ignored: "charge.updated" });
  });
});
