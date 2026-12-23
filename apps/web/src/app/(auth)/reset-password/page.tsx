import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { api } from "@/lib/auth/api-client";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  // Ask the API for the link's state first, so a dead link shows its error before any input.
  const state = token
    ? await api<{ state: string }>(`/auth/password-reset/${encodeURIComponent(token)}`)
        .then((r) => r.state)
        .catch(() => "expired")
    : "expired";
  return <ResetPasswordForm token={token} initiallyDead={state !== "valid"} />;
}
