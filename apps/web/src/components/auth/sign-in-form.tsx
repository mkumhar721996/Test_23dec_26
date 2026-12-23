"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type SignInState } from "@/app/(auth)/actions";

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export function SignInForm({ inactive }: { inactive: boolean }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, {});
  const alert = state.alert;

  return (
    <div className="card stack-lg">
      <div className="stack-sm">
        <h1>Sign in</h1>
        <p className="text-muted">Use the email and password you registered with.</p>
      </div>

      {alert?.kind === "wrong-password" && (
        <div className="alert alert-danger" role="alert">
          <span>
            <strong>Email or password is incorrect.</strong>{" "}
            {alert.attemptsLeft !== undefined &&
              `You have ${alert.attemptsLeft} ${alert.attemptsLeft === 1 ? "attempt" : "attempts"} left before this account is locked for 15 minutes.`}
          </span>
        </div>
      )}
      {alert?.kind === "locked" && (
        <div className="alert alert-danger" role="alert">
          <span>
            <strong>This account is locked.</strong> After 5 failed sign-ins it is locked for 15 minutes
            {alert.until ? `, until ${timeFormat.format(new Date(alert.until))}` : ""}. Even the correct password is
            refused until then. <Link href="/forgot-password">Reset your password</Link> if you can&apos;t remember it.
          </span>
        </div>
      )}
      {alert?.kind === "pending-partner" && (
        <div className="alert alert-warning" role="alert">
          <span>
            <strong>Your partner application is awaiting approval.</strong> You can sign in once we approve it.
            {state.email ? ` We'll email ${state.email}.` : ""}
          </span>
        </div>
      )}
      {state.error && (
        <div className="alert alert-danger" role="alert">
          <span>{state.error}</span>
        </div>
      )}
      {inactive && !alert && (
        <div className="alert alert-info" role="status">
          You were signed out after 30 minutes of inactivity. Sign in again to continue.
        </div>
      )}
      {pending && (
        <div className="cluster" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>Signing you in…</span>
        </div>
      )}

      <form action={action} className="stack">
        <div className="field">
          <label htmlFor="si-email">Email</label>
          <input className="input" id="si-email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
        </div>
        <div className="field">
          <label htmlFor="si-pw">Password</label>
          <input className="input" id="si-pw" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          Sign in
        </button>
        <div className="split">
          <Link className="auth-link" href="/forgot-password">Forgot password?</Link>
          <Link className="auth-link" href="/sign-up">Create an account</Link>
        </div>
      </form>
    </div>
  );
}
