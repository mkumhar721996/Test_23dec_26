import { describe, expect, it } from "vitest";
import { signInAlert } from "@/lib/auth/sign-in-alert";

describe("signInAlert", () => {
  it("maps a wrong password with the attempts left", () => {
    expect(signInAlert({ status: 401, code: "INVALID_CREDENTIALS", attemptsLeft: 2 })).toEqual({
      kind: "wrong-password",
      attemptsLeft: 2,
    });
  });

  it("maps a wrong password without a count for an unknown email", () => {
    expect(signInAlert({ status: 401, code: "INVALID_CREDENTIALS" })).toEqual({
      kind: "wrong-password",
      attemptsLeft: undefined,
    });
  });

  it("maps a lockout with its end time", () => {
    expect(
      signInAlert({ status: 423, code: "ACCOUNT_LOCKED", lockedUntil: "2026-12-23T10:42:00Z" }),
    ).toMatchObject({ kind: "locked", until: "2026-12-23T10:42:00Z" });
  });

  it("maps a partner awaiting approval", () => {
    expect(signInAlert({ status: 403, code: "PARTNER_PENDING" })).toEqual({ kind: "pending-partner" });
  });

  it("has no alert for other errors", () => {
    expect(signInAlert({ status: 500, code: "BOOM" })).toBeNull();
  });
});
