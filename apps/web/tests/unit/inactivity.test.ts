import { describe, expect, it } from "vitest";
import { inactivityWarning } from "@/lib/auth/inactivity";

const MIN = 60_000;

describe("inactivityWarning", () => {
  it("warns from 29 minutes idle", () => {
    expect(inactivityWarning(0, 29 * MIN)).toEqual({ warn: true, msLeft: MIN });
  });

  it("does not warn at 28 minutes", () => {
    expect(inactivityWarning(0, 28 * MIN).warn).toBe(false);
  });

  it("reports nothing left at 30 minutes and after", () => {
    expect(inactivityWarning(0, 30 * MIN)).toEqual({ warn: true, msLeft: 0 });
    expect(inactivityWarning(0, 45 * MIN).msLeft).toBe(0);
  });
});
