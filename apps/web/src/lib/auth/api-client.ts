export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly body: Record<string, unknown>;

  constructor(status: number, body: Record<string, unknown>) {
    super(String(body.message ?? `API error ${status}`));
    this.status = status;
    this.code = String(body.code ?? "UNKNOWN");
    this.body = body;
  }

  get attemptsLeft(): number | undefined {
    return typeof this.body.attemptsLeft === "number" ? this.body.attemptsLeft : undefined;
  }

  get lockedUntil(): string | undefined {
    return typeof this.body.lockedUntil === "string" ? this.body.lockedUntil : undefined;
  }
}

/** The only place the Web App meets the Commerce API (ADR-0001). Server-side only. */
export async function api<T = void>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown; token?: string } = {},
): Promise<T> {
  const base = process.env.API_BASE_URL ?? "http://localhost:3000";
  const res = await fetch(`${base}${path}`, {
    method: options.method ?? (options.body === undefined ? "GET" : "POST"),
    headers: {
      "content-type": "application/json",
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    throw new ApiError(res.status, body);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export interface SignedIn {
  accessToken: string;
  expiresIn: number;
  accountId: string;
  email: string;
  roles: string[];
  area: string;
}

export interface SessionView {
  accountId: string;
  email: string;
  roles: string[];
  area: string;
  lastActivityAt: string;
}
