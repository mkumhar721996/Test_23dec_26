"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction, type SignUpState } from "@/app/(auth)/actions";
import { AREA_TITLES } from "@/lib/auth/area-routes";

const ACCOUNT_TYPES = [
  { id: "buyer", label: "Buyer", hint: "Shop and order" },
  { id: "seller", label: "Seller", hint: "List and sell products" },
] as const;

export function SignUpForm() {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUpAction, {});

  if (state.done) {
    const area = state.done.area.split("/").pop() ?? "buyer";
    const role = (AREA_TITLES[area]?.role ?? "buyer").toLowerCase();
    return (
      <div className="card stack-lg">
        <div className="empty-state">
          <span className="badge badge-success">Account created</span>
          <h2>Welcome</h2>
          <p className="text-muted">Your {role} account is ready.</p>
          <Link className="btn btn-primary auto" href={state.done.area}>
            Go to your {role} area
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card stack-lg">
      <div className="stack-sm">
        <h1>Create your account</h1>
        <p className="text-muted">Choose how you&apos;ll use Web App.</p>
      </div>
      {state.error && (
        <div className="alert alert-danger" role="alert">
          <span>{state.error}</span>
        </div>
      )}
      <form action={action} className="stack">
        <fieldset className="picker">
          <legend>Account type</legend>
          {ACCOUNT_TYPES.map((type, i) => (
            <label key={type.id}>
              <input className="radio" type="radio" name="accountType" value={type.id} defaultChecked={i === 0} />
              <span>
                {type.label}
                <small>{type.hint}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="text-sm text-muted">
          Delivery partners <Link href="/partner/apply">apply here</Link>. Warehouse staff and admins join by
          invitation.
        </p>
        <div className="field">
          <label htmlFor="su-email">Email</label>
          <input
            className={`input${state.emailError ? " is-invalid" : ""}`}
            id="su-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
            aria-invalid={state.emailError ? true : undefined}
            aria-describedby={state.emailError ? "su-err" : undefined}
          />
          {state.emailError && (
            <span className="field-error" id="su-err">
              {state.emailError}
            </span>
          )}
        </div>
        <div className="field">
          <label htmlFor="su-pw">Password</label>
          <input
            className="input"
            id="su-pw"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            aria-describedby="su-hint"
          />
          <span className="field-hint" id="su-hint">
            At least 10 characters.
          </span>
        </div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          Create account
        </button>
        <p className="text-sm">
          Already registered? <Link href="/sign-in">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
