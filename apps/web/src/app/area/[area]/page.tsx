import { notFound, redirect } from "next/navigation";
import "../../auth.css";
import { signOutAction } from "@/app/(auth)/actions";
import { api, ApiError, type SessionView } from "@/lib/auth/api-client";
import { AREA_TITLES } from "@/lib/auth/area-routes";
import { readSessionToken } from "@/lib/auth/session-cookie";
import { InactivityBanner } from "./inactivity-banner";

export default async function AreaPage({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  const info = AREA_TITLES[area];
  if (!info) notFound();

  const token = await readSessionToken();
  if (!token) redirect("/sign-in");
  let session: SessionView;
  try {
    session = await api<SessionView>("/auth/session", { token });
  } catch (e) {
    // The API ended the session (30 minutes idle, sign-out, or an invalid token).
    if (e instanceof ApiError && e.status === 401) redirect("/sign-in?reason=inactive");
    throw e;
  }

  return (
    <main className="auth-wrap stack-lg">
      <div className="split">
        <span className="badge badge-success">Signed in as {info.role}</span>
        <form action={signOutAction}>
          <button className="btn btn-secondary btn-sm" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <div className="card stack">
        <h1>{info.title}</h1>
        <p className="text-muted wrap">{session.email}</p>
        <p>Your role&apos;s pages appear here.</p>
      </div>
      <InactivityBanner lastActivityAt={session.lastActivityAt} />
    </main>
  );
}
