import { describe, expect, it } from "vitest";
import { formatPrice, isHindi, viewState } from "@/lib/search-view";
import type { SearchResponse } from "@/lib/search-api";

const base: SearchResponse = { query: "x", total: 0, results: [], suggestions: [] };

describe("viewState", () => {
  it("is no-match with no results and no suggestions (AC4)", () => {
    expect(viewState(base, "x")).toBe("no-match");
  });

  it("is empty with no results but a suggestion (AC4, AC5)", () => {
    expect(viewState({ ...base, suggestions: ["चाय"] }, "चाए")).toBe("empty");
  });

  it("is default when there are results", () => {
    const result = { id: "1", name: "n", description: "d", price: 1, currency: "INR" as const, matchedIn: "name" as const };
    expect(viewState({ ...base, total: 1, results: [result] }, "n")).toBe("default");
  });
});

describe("isHindi", () => {
  it("detects Devanagari", () => {
    expect(isHindi("चाय")).toBe(true);
  });

  it("is false for Latin script (AC8)", () => {
    expect(isHindi("green tea")).toBe(false);
  });
});

describe("formatPrice", () => {
  it("formats INR", () => {
    expect(formatPrice(285, "INR")).toContain("285");
  });
});
