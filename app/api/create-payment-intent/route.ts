import { NextResponse } from "next/server";
import { requireUser } from "@/server/guards";
import { jsonError, parseBody } from "@/server/http";
import { createPaymentIntentSchema } from "@/features/checkout/schemas";
import { CheckoutError, prepareCheckout } from "@/features/checkout/service";
import { reportError } from "@/server/observability";

/**
 * Se mantiene como route handler (no Server Action): lo invoca un useEffect
 * al montar el checkout y responde con códigos HTTP que el cliente interpreta (401 → login).
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const body = await parseBody(req, createPaymentIntentSchema);
  if (body.error) return body.error;

  try {
    const result = await prepareCheckout({
      userId: auth.user.id,
      items: body.data.items,
      paymentIntentId: body.data.payment_intent_id,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CheckoutError) return jsonError(error.message, 409);
    reportError("create-payment-intent", error);
    return jsonError("Ocurrió un error al procesar el pago", 500);
  }
}
