import { AcceptInvitationForm, type InvitationDetails } from "@/components/auth/accept-invitation-form";
import { api } from "@/lib/auth/api-client";

export default async function AcceptInvitationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const invitation = token
    ? await api<InvitationDetails>(`/invitations/${encodeURIComponent(token)}`).catch(
        (): InvitationDetails => ({ state: "expired" }),
      )
    : ({ state: "expired" } as InvitationDetails);
  return <AcceptInvitationForm token={token} invitation={invitation} />;
}
