import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { scrubEvent } from "./sentry.config";

describe("scrubEvent", () => {
  it("filtra cookies, credenciales, firma de Stripe e IP", () => {
    const event = scrubEvent({
      type: undefined,
      request: {
        url: "https://kya.test/api/stripe-webhook",
        cookies: { "next-auth.session-token": "secreto" },
        headers: {
          Cookie: "next-auth.session-token=secreto",
          authorization: "Bearer x",
          "stripe-signature": "t=1,v1=abc",
          "x-forwarded-for": "203.0.113.7",
          "user-agent": "Mozilla",
        },
      },
    } as ErrorEvent);

    expect(event.request?.cookies).toBeUndefined();
    expect(event.request?.headers).toEqual({
      Cookie: "[filtrado]",
      authorization: "[filtrado]",
      "stripe-signature": "[filtrado]",
      "x-forwarded-for": "[filtrado]",
      "user-agent": "Mozilla",
    });
  });

  it("del usuario solo conserva el id", () => {
    const withId = scrubEvent({ type: undefined, user: { id: "u1", email: "ana@test.local", ip_address: "203.0.113.7" } } as ErrorEvent);
    expect(withId.user).toEqual({ id: "u1" });

    const anonymous = scrubEvent({ type: undefined, user: { email: "ana@test.local" } } as ErrorEvent);
    expect(anonymous.user).toBeUndefined();
  });
});
