"use client";

import Link from "next/link";
import { useActionState } from "react";
import { acceptInvitationAction, type InvitationState } from "@/app/(auth)/actions";

export interface InvitationDetails {
  state: "valid" | "expired" | "used";
  email?: string;
  role?: string;
  invitedBy?: string | null;
  expiresAt?: string;
}

const ROLE_LABELS: Record<string, string> = { warehouse_staff: "Warehouse staff", admin: "Admin" };
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function AcceptInvitationForm({ token, invitation }: { token: string; invitation: InvitationDetails }) {
  const [state, action, pending] = useActionState<InvitationState, FormData>(acceptInvitationAction, {});
  const roleLabel = ROLE_LABELS[invitation.role ?? ""] ?? "team member";

  if (state.done) {
    return (
      <div className="card stack">
        <div className="alert alert-success" role="status">
          <span>
            <strong>Account created.</strong> You can now sign in as {roleLabel.toLowerCase()}.
          </span>
        </div>
        <Link className="btn btn-primary" href="/sign-in">
          Sign in
        </Link>
      </div>
    );
  }

  if (invitation.state === "used" || state.used) {
    return (
      <div className="card stack">
        <h1>This invitation was already used</h1>
        <div className="alert alert-warning" role="alert">
          <span>
            An account was already created with this invitation. Nothing has changed: sign in with your original
            email and password.
          </span>
        </div>
        <Link className="btn btn-primary" href="/sign-in">
          Sign in
        </Link>
      </div>
    );
  }

  if (invitation.state === "expired" || state.expired) {
    return (
      <div className="card stack">
        <h1>This invitation has expired</h1>
        <div className="alert alert-danger" role="alert">
          <span>Invitations work for 7 days. Ask an admin to send you a new one.</span>
        </div>
        <Link className="btn btn-secondary" href="/sign-in">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="card stack-lg">
      <div className="stack-sm">
        <h1>Accept your invitation</h1>
        <p className="text-muted">Set a password to create your account.</p>
      </div>
      <dl className="meta">
        <dt>Role</dt>
        <dd>
          <span className="badge badge-neutral">{roleLabel}</span>
        </dd>
        {invitation.invitedBy && (
          <>
            <dt>Invited by</dt>
            <dd className="wrap">{invitation.invitedBy}</dd>
          </>
        )}
        {invitation.expiresAt && (
          <>
            <dt>Expires</dt>
            <dd>{dateFormat.format(new Date(invitation.expiresAt))}</dd>
          </>
        )}
      </dl>
      <form action={action} className="stack">
        {state.error && (
          <div className="alert alert-danger" role="alert">
            <span>{state.error}</span>
          </div>
        )}
        <input type="hidden" name="token" value={token} />
        <div className="field">
          <label htmlFor="in-email">Email</label>
          <input className="input" id="in-email" type="email" value={invitation.email ?? ""} readOnly />
        </div>
        <div className="field">
          <label htmlFor="in-pw">Password</label>
          <input
            className="input"
            id="in-pw"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            aria-describedby="in-h"
          />
          <span className="field-hint" id="in-h">
            At least 10 characters.
          </span>
        </div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          Create account
        </button>
      </form>
    </div>
  );
}
