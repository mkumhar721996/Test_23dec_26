import { describe, expect, it } from "vitest";
import { formatPrice } from "@/lib/format-price";

describe("formatPrice", () => {
  it("shows whole amounts without decimals", () => {
    expect(formatPrice(450, "INR")).toBe("₹450");
  });

  it("keeps two decimals for fractional amounts", () => {
    expect(formatPrice(449.5, "INR")).toBe("₹449.50");
  });
});
