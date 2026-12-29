import { describe, expect, it } from "vitest";
import { formatCents, toCents } from "./money";

describe("toCents", () => {
  it.each([
    [102.99, 10299],
    [0.1 + 0.2, 30], // 0.30000000000000004
    [0, 0],
  ])("%d → %d centavos", (dollars, cents) => {
    expect(toCents(dollars)).toBe(cents);
  });
});

describe("formatCents", () => {
  it("formatea en dólares", () => {
    expect(formatCents(10299)).toBe("$102.99");
    expect(formatCents(5)).toBe("$0.05");
    expect(formatCents(123456789)).toBe("$1,234,567.89");
  });
});
