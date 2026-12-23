export type SignInAlert =
  | { kind: "wrong-password"; attemptsLeft?: number }
  | { kind: "locked"; until: string }
  | { kind: "pending-partner" };

/** Maps the API's sign-in error code to the alert the Sign in screen shows. */
export function signInAlert(err: {
  status: number;
  code: string;
  attemptsLeft?: number;
  lockedUntil?: string;
}): SignInAlert | null {
  if (err.code === "INVALID_CREDENTIALS") return { kind: "wrong-password", attemptsLeft: err.attemptsLeft };
  if (err.code === "ACCOUNT_LOCKED") return { kind: "locked", until: err.lockedUntil ?? "" };
  if (err.code === "PARTNER_PENDING") return { kind: "pending-partner" };
  return null;
}
