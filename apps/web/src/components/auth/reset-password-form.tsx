"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmResetAction, type ResetState } from "@/app/(auth)/actions";

export function ResetPasswordForm({ token, initiallyDead }: { token: string; initiallyDead: boolean }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(confirmResetAction, {});

  if (initiallyDead || state.expired) {
    return (
      <div className="card stack">
        <h1>This reset link no longer works</h1>
        <div className="alert alert-danger" role="alert">
          <span>The link has expired or was already used. Reset links work once, for 24 hours.</span>
        </div>
        <Link className="btn btn-primary" href="/forgot-password">
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (state.done) {
    return (
      <div className="card stack">
        <div className="alert alert-success" role="status">
          <span>
            <strong>Password updated.</strong> Sign in with your new password.
          </span>
        </div>
        <Link className="btn btn-primary" href="/sign-in">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="card stack-lg">
      <div className="stack-sm">
        <h1>Choose a new password</h1>
        <p className="text-muted">The link works once, for 24 hours.</p>
      </div>
      <form action={action} className="stack">
        {state.error && (
          <div className="alert alert-danger" role="alert">
            <span>{state.error}</span>
          </div>
        )}
        <input type="hidden" name="token" value={token} />
        <div className="field">
          <label htmlFor="rp-pw">New password</label>
          <input
            className="input"
            id="rp-pw"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            aria-describedby="rp-h"
          />
          <span className="field-hint" id="rp-h">
            At least 10 characters.
          </span>
        </div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          Save new password
        </button>
      </form>
    </div>
  );
}
