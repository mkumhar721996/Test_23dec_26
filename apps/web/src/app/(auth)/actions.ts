"use server";

import { redirect } from "next/navigation";
import { api, ApiError, type SignedIn } from "@/lib/auth/api-client";
import { areaForRole } from "@/lib/auth/area-routes";
import { clearSessionToken, readSessionToken, storeSessionToken } from "@/lib/auth/session-cookie";
import { signInAlert, type SignInAlert } from "@/lib/auth/sign-in-alert";

const field = (data: FormData, name: string) => String(data.get(name) ?? "");

export type SignInState = { alert?: SignInAlert; error?: string; email?: string };
export type SignUpState = {
  done?: { role: string; area: string; email: string };
  emailError?: string;
  error?: string;
  email?: string;
};
export type ForgotState = { sentTo?: string; error?: string };
export type ResetState = { done?: true; expired?: true; error?: string };
export type InvitationState = { done?: true; expired?: true; used?: true; error?: string };
export type PartnerState = { submittedAt?: string; name?: string; email?: string; emailError?: string; error?: string };

const GENERIC = "Something went wrong. Try again in a moment.";

export async function signInAction(_prev: SignInState, data: FormData): Promise<SignInState> {
  let area: string;
  try {
    const session = await api<SignedIn>("/auth/sign-in", {
      body: { email: field(data, "email"), password: field(data, "password") },
    });
    await storeSessionToken(session.accessToken, session.expiresIn);
    area = areaForRole(session.roles);
  } catch (e) {
    if (e instanceof ApiError) {
      const alert = signInAlert(e);
      if (alert) return { alert, email: field(data, "email") };
      return { error: e.message, email: field(data, "email") };
    }
    return { error: GENERIC, email: field(data, "email") };
  }
  redirect(area);
}

export async function signUpAction(_prev: SignUpState, data: FormData): Promise<SignUpState> {
  try {
    const session = await api<SignedIn>("/auth/sign-up", {
      body: {
        email: field(data, "email"),
        password: field(data, "password"),
        accountType: field(data, "accountType"),
      },
    });
    await storeSessionToken(session.accessToken, session.expiresIn);
    return { done: { role: session.roles[0], area: areaForRole(session.roles), email: session.email } };
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.code === "EMAIL_TAKEN") {
        return { emailError: "An account with this email already exists. Sign in or reset your password.", email: field(data, "email") };
      }
      return { error: e.message, email: field(data, "email") };
    }
    return { error: GENERIC, email: field(data, "email") };
  }
}

export async function requestResetAction(_prev: ForgotState, data: FormData): Promise<ForgotState> {
  const email = field(data, "email");
  try {
    await api("/auth/password-reset/request", { body: { email } });
    return { sentTo: email };
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : GENERIC };
  }
}

export async function confirmResetAction(_prev: ResetState, data: FormData): Promise<ResetState> {
  try {
    await api("/auth/password-reset/confirm", {
      body: { token: field(data, "token"), password: field(data, "password") },
    });
    return { done: true };
  } catch (e) {
    if (e instanceof ApiError) return e.status === 410 ? { expired: true } : { error: e.message };
    return { error: GENERIC };
  }
}

export async function acceptInvitationAction(_prev: InvitationState, data: FormData): Promise<InvitationState> {
  try {
    await api(`/invitations/${encodeURIComponent(field(data, "token"))}/accept`, {
      body: { password: field(data, "password") },
    });
    return { done: true };
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.code === "INVITATION_USED") return { used: true };
      if (e.code === "INVITATION_EXPIRED") return { expired: true };
      return { error: e.message };
    }
    return { error: GENERIC };
  }
}

export async function applyAsPartnerAction(_prev: PartnerState, data: FormData): Promise<PartnerState> {
  const email = field(data, "email");
  try {
    const res = await api<{ submittedAt: string }>("/partner-applications", {
      body: { fullName: field(data, "fullName"), email, password: field(data, "password") },
    });
    return { submittedAt: res.submittedAt, name: field(data, "fullName"), email };
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.code === "EMAIL_TAKEN") {
        return { emailError: "An account with this email already exists. Sign in or reset your password." };
      }
      return { error: e.message };
    }
    return { error: GENERIC };
  }
}

export async function touchSessionAction(): Promise<boolean> {
  const token = await readSessionToken();
  if (!token) return false;
  try {
    await api("/auth/session/touch", { method: "POST", body: {}, token });
    return true;
  } catch {
    return false;
  }
}

export async function signOutAction(): Promise<void> {
  const token = await readSessionToken();
  if (token) await api("/auth/sign-out", { method: "POST", body: {}, token }).catch(() => undefined);
  await clearSessionToken();
  redirect("/sign-in");
}
