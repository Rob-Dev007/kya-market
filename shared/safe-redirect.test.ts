import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/checkout", "/producto/abc?color=Negro", "/"])("acepta la ruta interna %s", (path) => {
    expect(safeRedirectPath(path)).toBe(path);
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "checkout",
    "",
  ])("rechaza %s (redirección abierta)", (path) => {
    expect(safeRedirectPath(path)).toBe("/cart");
  });

  it("usa el fallback si no es un string", () => {
    expect(safeRedirectPath(undefined, "/")).toBe("/");
    expect(safeRedirectPath(["/checkout"], "/")).toBe("/");
  });
});
