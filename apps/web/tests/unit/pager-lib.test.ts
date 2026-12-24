import { describe, expect, it } from "vitest";
import { pageHref, parsePage } from "@/lib/pager";

describe("parsePage", () => {
  it("accepts positive integers and turns anything else into 1", () => {
    expect(parsePage("2")).toBe(2);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-3")).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("1.5")).toBe(1);
    expect(parsePage(undefined)).toBe(1);
  });
});

describe("pageHref", () => {
  it("links to the category page, leaving page 1 without a query", () => {
    expect(pageHref("phones", 2)).toBe("/categories/phones?page=2");
    expect(pageHref("phones", 1)).toBe("/categories/phones");
  });
});
