import { beforeEach, describe, expect, it, vi } from "vitest";

const Sentry = vi.hoisted(() => ({ captureException: vi.fn(), captureMessage: vi.fn() }));
vi.mock("@sentry/nextjs", () => Sentry);

const { reportError, reportIncident } = await import("./observability");

describe("observability", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it("reportError registra en consola y envía la excepción con su scope", () => {
    const error = new Error("boom");
    reportError("checkout", error, { orderId: "o1" });

    expect(console.error).toHaveBeenCalledWith("[checkout]", error, { orderId: "o1" });
    expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { scope: "checkout" }, extra: { orderId: "o1" } });
  });

  it("reportIncident usa el nivel indicado", () => {
    reportIncident("stripe-webhook", "Sin stock", { orderId: "o1" }, "warning");

    expect(console.warn).toHaveBeenCalledWith("[stripe-webhook] Sin stock", { orderId: "o1" });
    expect(Sentry.captureMessage).toHaveBeenCalledWith("Sin stock", {
      level: "warning",
      tags: { scope: "stripe-webhook" },
      extra: { orderId: "o1" },
    });
  });
});
