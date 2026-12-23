"use client";

import Link from "next/link";
import { useActionState } from "react";
import { applyAsPartnerAction, type PartnerState } from "@/app/(auth)/actions";

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function PartnerApplicationForm() {
  const [state, action, pending] = useActionState<PartnerState, FormData>(applyAsPartnerAction, {});

  if (state.submittedAt) {
    return (
      <div className="card stack">
        <div className="cluster">
          <h1>Application submitted</h1>
          <span className="badge badge-warning">Awaiting approval</span>
        </div>
        <p>
          Thanks, {state.name}. We&apos;ll email {state.email} when a decision is made. You can&apos;t sign in until
          then.
        </p>
        <dl className="meta">
          <dt>Submitted</dt>
          <dd>{dateTimeFormat.format(new Date(state.submittedAt))}</dd>
          <dt>Status</dt>
          <dd>Awaiting approval</dd>
        </dl>
        <Link className="btn btn-primary" href="/sign-in">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="card stack-lg">
      <div className="stack-sm">
        <h1>Apply as a delivery partner</h1>
        <p className="text-muted">We review every application before you can sign in.</p>
      </div>
      <form action={action} className="stack">
        {state.error && (
          <div className="alert alert-danger" role="alert">
            <span>{state.error}</span>
          </div>
        )}
        <div className="field">
          <label htmlFor="pa-name">Full name</label>
          <input className="input" id="pa-name" name="fullName" autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="pa-email">Email</label>
          <input
            className={`input${state.emailError ? " is-invalid" : ""}`}
            id="pa-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={state.emailError ? true : undefined}
            aria-describedby={state.emailError ? "pa-err" : undefined}
          />
          {state.emailError && (
            <span className="field-error" id="pa-err">
              {state.emailError}
            </span>
          )}
        </div>
        <div className="field">
          <label htmlFor="pa-pw">Password</label>
          <input
            className="input"
            id="pa-pw"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            aria-describedby="pa-h"
          />
          <span className="field-hint" id="pa-h">
            At least 10 characters.
          </span>
        </div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          Submit application
        </button>
        <Link className="auth-link" href="/sign-in">
          Back to sign in
        </Link>
      </form>
    </div>
  );
}
