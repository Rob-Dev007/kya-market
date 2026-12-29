import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { redirect } from "next/navigation";
import type { CurrentUser } from "@/server/auth/session";

const getCurrentUser = vi.fn<() => Promise<CurrentUser | null>>();
vi.mock("@/server/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));

const reportError = vi.fn();
vi.mock("@/server/observability", () => ({ reportError: (...args: unknown[]) => reportError(...args) }));

const { ActionError, adminAction, publicAction, userAction } = await import("./actions");

const user = (role: "USER" | "ADMIN"): CurrentUser => ({
  id: "u1",
  name: "Ana",
  email: "ana@test.local",
  image: null,
  role,
  createdAt: "",
  updateAt: "",
  emailVerified: null,
});

const schema = z.object({ qty: z.number().int().min(1) });

describe("wrappers de Server Actions", () => {
  it("publicAction no exige sesión y pasa el usuario (o null)", async () => {
    getCurrentUser.mockResolvedValue(null);
    const handler = vi.fn(async (_input: { qty: number }, ctx: { user: CurrentUser | null }) => ctx.user);
    expect(await publicAction(schema, handler)({ qty: 1 })).toEqual({ ok: true, data: null });
  });

  it("userAction rechaza sin sesión y no ejecuta el handler", async () => {
    getCurrentUser.mockResolvedValue(null);
    const handler = vi.fn();
    expect(await userAction(schema, handler)({ qty: 1 })).toEqual({ ok: false, error: "Debes iniciar sesión" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("adminAction rechaza a un usuario sin rol ADMIN", async () => {
    getCurrentUser.mockResolvedValue(user("USER"));
    const handler = vi.fn();
    expect(await adminAction(schema, handler)({ qty: 1 })).toEqual({ ok: false, error: "Acceso denegado" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("valida el input antes de ejecutar y devuelve errores por campo", async () => {
    getCurrentUser.mockResolvedValue(user("ADMIN"));
    const handler = vi.fn();
    const result = await adminAction(schema, handler)({ qty: 0 });
    expect(result).toMatchObject({ ok: false, error: "Datos inválidos", fieldErrors: { qty: expect.any(Array) } });
    expect(handler).not.toHaveBeenCalled();
  });

  it("muestra el mensaje de un ActionError", async () => {
    getCurrentUser.mockResolvedValue(user("USER"));
    const result = await userAction(schema, async () => {
      throw new ActionError("Sin stock");
    })({ qty: 1 });
    expect(result).toEqual({ ok: false, error: "Sin stock" });
    expect(reportError).not.toHaveBeenCalled(); // un error de negocio no es un incidente
  });

  it("oculta los errores inesperados al cliente", async () => {
    getCurrentUser.mockResolvedValue(user("USER"));
    const result = await userAction(schema, async () => {
      throw new Error("connection string mongodb://secreto");
    })({ qty: 1 });
    expect(result).toEqual({ ok: false, error: "Ocurrió un error inesperado, inténtalo de nuevo" });
    expect(reportError).toHaveBeenCalledWith("server-action", expect.any(Error));
  });

  it("controla un fallo al resolver la sesión (BD caída)", async () => {
    getCurrentUser.mockRejectedValue(new Error("ECONNREFUSED"));
    const result = await userAction(schema, vi.fn())({ qty: 1 });
    expect(result).toMatchObject({ ok: false });
  });

  it("deja pasar redirect() a Next", async () => {
    getCurrentUser.mockResolvedValue(user("USER"));
    const action = userAction(schema, async () => redirect("/orders"));
    await expect(action({ qty: 1 })).rejects.toThrow("NEXT_REDIRECT");
  });
});
