import { describe, expect, it } from "vitest";
import { formatDateTime, formatPrice, hasStarted, seatLabel } from "./format";

describe("format helpers", () => {
  it("formats price in INR and shows Free for 0", () => {
    expect(formatPrice("0")).toBe("Free");
    expect(formatPrice("499.50")).toContain("499.50");
    expect(formatPrice("499.50")).toContain("₹");
  });

  it("formats seat labels", () => {
    expect(seatLabel(0)).toBe("Sold out");
    expect(seatLabel(3)).toBe("Only 3 left");
    expect(seatLabel(5)).toBe("Only 5 left");
    expect(seatLabel(6)).toBe("6 seats left");
  });

  it("formats dates and detects started events", () => {
    expect(formatDateTime("2999-01-01T20:00:00Z")).toBeTruthy();
    expect(hasStarted("2000-01-01T00:00:00Z")).toBe(true);
    expect(hasStarted("2999-01-01T00:00:00Z")).toBe(false);
  });
});
