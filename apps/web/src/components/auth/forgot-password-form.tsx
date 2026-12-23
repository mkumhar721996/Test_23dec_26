"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { requestResetAction, type ForgotState } from "@/app/(auth)/actions";
import { useToast } from "./toast";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestResetAction, {});
  const { toast, show } = useToast();
  const [resending, setResending] = useState(false);

  async function resend(email: string) {
    setResending(true);
    const data = new FormData();
    data.set("email", email);
    const result = await requestResetAction({}, data);
    setResending(false);
    show(result.error ?? `Another link sent to ${email}`);
  }

  return (
    <div className="card stack-lg">
      <div className="stack-sm">
        <h1>Reset your password</h1>
        <p className="text-muted">Enter your email and we&apos;ll send a reset link.</p>
      </div>
      {state.sentTo ? (
        <div className="stack">
          <div className="alert alert-success" role="status">
            <span>
              <strong>Reset link sent.</strong> Check {state.sentTo}. The link works for 24 hours.
            </span>
          </div>
          <Link className="btn btn-secondary" href="/sign-in">
            Back to sign in
          </Link>
          <button className="linkbtn" type="button" disabled={resending} onClick={() => resend(state.sentTo!)}>
            Send the link again
          </button>
        </div>
      ) : (
        <form action={action} className="stack">
          {state.error && (
            <div className="alert alert-danger" role="alert">
              <span>{state.error}</span>
            </div>
          )}
          <div className="field">
            <label htmlFor="fp-email">Email</label>
            <input className="input" id="fp-email" name="email" type="email" autoComplete="email" required />
          </div>
          <button className="btn btn-primary" type="submit" disabled={pending}>
            Send reset link
          </button>
          <Link className="auth-link" href="/sign-in">
            Back to sign in
          </Link>
        </form>
      )}
      {toast}
    </div>
  );
}
