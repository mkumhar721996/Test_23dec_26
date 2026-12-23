"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { touchSessionAction } from "@/app/(auth)/actions";
import { useToast } from "@/components/auth/toast";
import { inactivityWarning, INACTIVITY_MS } from "@/lib/auth/inactivity";

/** Informs the user; the API is the authority and ends the session itself. */
export function InactivityBanner({ lastActivityAt }: { lastActivityAt: string }) {
  const router = useRouter();
  const [last, setLast] = useState(() => new Date(lastActivityAt).getTime());
  const [now, setNow] = useState(() => Date.now());
  const { toast, show } = useToast();

  useEffect(() => {
    setLast(new Date(lastActivityAt).getTime());
  }, [lastActivityAt]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { warn, msLeft } = inactivityWarning(last, now);

  if (warn && msLeft === 0) {
    // The API has ended the session by now; the next server render would redirect to sign in.
    return (
      <div className="card">
        <div className="empty-state">
          <h2>You were signed out</h2>
          <p className="text-muted">After 30 minutes of inactivity, we sign you out to keep your account safe.</p>
          <Link className="btn btn-primary auto" href="/sign-in?reason=inactive">
            Sign in again
          </Link>
        </div>
      </div>
    );
  }

  async function stay() {
    if (await touchSessionAction()) {
      setLast(Date.now());
      show("Still signed in. Inactivity timer reset to 30 minutes.");
    } else {
      router.refresh();
    }
  }

  return (
    <>
      {warn && (
        <div className="card stack-sm" role="status">
          <strong>You&apos;ve been inactive for {Math.floor((INACTIVITY_MS - msLeft) / 60_000)} minutes.</strong>
          <div className="timer" aria-hidden="true">
            <span style={{ width: `${Math.round((msLeft / 60_000) * 100)}%` }} />
          </div>
          <p className="text-sm text-muted">
            You&apos;ll be signed out in {msLeft > 30_000 ? "1 minute" : `${Math.ceil(msLeft / 1000)} seconds`}. Any
            activity keeps you signed in.
          </p>
          <button className="btn btn-secondary auto" type="button" onClick={stay}>
            Stay signed in
          </button>
        </div>
      )}
      {toast}
    </>
  );
}
