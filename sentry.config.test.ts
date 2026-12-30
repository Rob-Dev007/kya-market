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

describe("scrubEvent: datos personales dentro de los mensajes", () => {
  // Mensaje real de Prisma 6 ante un argumento inválido (igual con errorFormat "minimal").
  const prismaMessage = [
    "",
    "Invalid `prisma.user.create()` invocation:",
    "",
    "{",
    "  data: {",
    '    email: "ana@test.local",',
    '    hashedPassword: "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy",',
    '    role: "NOPE"',
    "          ~~~~~~",
    "  }",
    "}",
    "",
    "Invalid value for argument `role`. Expected Role.",
  ].join("\n");

  it("elimina los argumentos de una consulta de Prisma y conserva el diagnóstico", () => {
    const event = scrubEvent({ type: undefined, exception: { values: [{ type: "Error", value: prismaMessage }] } } as ErrorEvent);
    const value = event.exception!.values![0].value!;

    expect(value).not.toContain("ana@test.local");
    expect(value).not.toContain("$2b$10$");
    expect(value).toContain("Invalid `prisma.user.create()` invocation: [argumentos filtrados]");
    expect(value).toContain("Invalid value for argument `role`. Expected Role.");
  });

  it("enmascara emails y hashes en el mensaje, las migas y el contexto extra", () => {
    const event = scrubEvent({
      type: undefined,
      message: "Fallo al registrar ana@test.local",
      breadcrumbs: [{ message: "login de Bob@Example.COM" }],
      extra: { nested: { list: ["$2a$12$abcdefghijklmnopqrstuv", 42] }, orderId: "o1" },
    } as ErrorEvent);

    expect(event.message).toBe("Fallo al registrar [email]");
    expect(event.breadcrumbs![0].message).toBe("login de [email]");
    expect(event.extra).toEqual({ nested: { list: ["[hash]", 42] }, orderId: "o1" });
  });
});
