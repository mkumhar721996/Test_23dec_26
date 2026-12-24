// Typed calls to the Commerce API; the Web App reaches backend data only through it (ADR-0001).

export type StaffRole = "owner" | "manager" | "staff";
export type DocumentKind = "government_id" | "bank_statement";

export type Region = { code: string; name: string; taxRegistration: boolean };

export type VerificationStatus = {
  sellerId?: string;
  status: "not_submitted" | "checking" | "verified" | "pending_staff_review" | "rejected" | "action_needed";
  method?: "automatic" | "staff";
  decidedAt?: string;
  submittedAt?: string;
  reason?: string;
  reuploadKind?: DocumentKind;
  details?: {
    businessName: string;
    region: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    address: string;
    taxId?: string;
  };
};

export type StaffUser = { name: string; email: string; role: StaffRole; addedAt: string };
export type StaffList = { staff: StaffUser[]; me?: { name: string; role: StaffRole } };
export type NewStaffUser = { name: string; email: string; role: "manager" | "staff" };

export type DocumentSummary = {
  id: string;
  kind: DocumentKind;
  storedAt: string;
  viewableUntil: string;
  expired: boolean;
};
export type DocumentList = { storageReview: "approved" | "pending"; documents: DocumentSummary[] };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors: Record<string, string> = {},
  ) {
    super(message);
  }
}

const baseUrl = () => process.env.NEXT_PUBLIC_COMMERCE_API_URL ?? "http://127.0.0.1:3001";

/** Dev-only identity headers, honoured by the API only when ALLOW_DEV_ACTOR=true. */
function devActorHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const set = (name: string, value: string | undefined) => {
    if (value) headers[name] = value;
  };
  set("x-dev-user-id", process.env.NEXT_PUBLIC_DEV_USER_ID);
  set("x-dev-user-email", process.env.NEXT_PUBLIC_DEV_USER_EMAIL);
  set("x-dev-user-name", process.env.NEXT_PUBLIC_DEV_USER_NAME);
  set("x-dev-platform-staff", process.env.NEXT_PUBLIC_DEV_PLATFORM_STAFF);
  return headers;
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: { ...devActorHeaders(), ...(init.headers as Record<string, string> | undefined) },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      message?: string | string[];
      errors?: Record<string, string>;
    };
    const message = Array.isArray(body.message) ? body.message.join(" ") : body.message;
    throw new ApiError(response.status, message ?? "Something went wrong. Try again.", body.errors);
  }
  return response;
}

const json = async <T>(path: string, init?: RequestInit): Promise<T> =>
  (await request(path, init)).json() as Promise<T>;

export const sellersApi = {
  regions: () => json<Region[]>("/sellers/regions"),
  verification: () => json<VerificationStatus>("/sellers/me/verification"),
  submitVerification: (form: FormData) =>
    json<VerificationStatus>("/sellers/me/verification", { method: "POST", body: form }),
  staff: () => json<StaffList>("/sellers/me/staff"),
  addStaff: (user: NewStaffUser) =>
    json<StaffUser>("/sellers/me/staff", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(user),
    }),
  documents: () => json<DocumentList>("/sellers/me/documents"),
  documentBlob: async (id: string) => (await request(`/documents/${id}/content`)).blob(),
};
