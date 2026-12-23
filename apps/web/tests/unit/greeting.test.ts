import { describe, expect, it } from "vitest";
import { greeting } from "@/lib/greeting";

describe("greeting", () => {
  it("greets by name", () => {
    expect(greeting("world")).toBe("Hello, world!");
  });
});
