import { describe, expect, it } from "vitest";
import { documentView } from "@/lib/sellers/document-view";

const now = new Date("2026-12-23T00:00:00Z");

describe("documentView", () => {
  it("shows when a stored document stays viewable", () => {
    const view = documentView(
      {
        id: "d1",
        kind: "government_id",
        storedAt: "2024-02-14T00:00:00Z",
        viewableUntil: "2034-12-15T00:00:00Z",
        expired: false,
      },
      now,
    );
    expect(view.title).toBe("Government ID");
    expect(view.detail).toBe("Stored 14 Feb 2024 · viewable until 15 Dec 2034");
    expect(view.expired).toBe(false);
    expect(view.notice).toBeUndefined();
  });

  it("shows the expired state past the cut-off (AC11)", () => {
    const view = documentView(
      {
        id: "d2",
        kind: "government_id",
        storedAt: "2016-02-10T00:00:00Z",
        viewableUntil: "2026-12-11T00:00:00Z",
        expired: false,
      },
      now,
    );
    expect(view.expired).toBe(true);
    expect(view.detail).toBe("Stored 10 Feb 2016");
    expect(view.notice).toContain("10 years, 10 months and 1 day");
  });

  it("honours the server's expired flag", () => {
    const view = documentView(
      {
        id: "d3",
        kind: "bank_statement",
        storedAt: "2026-12-01T00:00:00Z",
        viewableUntil: "2037-10-02T00:00:00Z",
        expired: true,
      },
      now,
    );
    expect(view.title).toBe("Bank statement");
    expect(view.expired).toBe(true);
  });
});
