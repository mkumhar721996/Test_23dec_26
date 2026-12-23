import { cookies } from "next/headers";

const NAME = "session";

/** The API's access token lives in an HttpOnly cookie, so browser JavaScript never sees it. */
export async function storeSessionToken(token: string, maxAgeSeconds: number): Promise<void> {
  (await cookies()).set(NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export async function readSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(NAME)?.value;
}

export async function clearSessionToken(): Promise<void> {
  (await cookies()).delete(NAME);
}
