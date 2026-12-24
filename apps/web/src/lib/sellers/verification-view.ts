import type { VerificationStatus } from "./api-client";
import { formatDate } from "./format";

export type Tone = "neutral" | "success" | "warning" | "danger" | "info";

export type VerificationView = {
  title: string;
  badge: { label: string; tone: Tone };
  alert?: { tone: Tone; heading: string; body: string };
  showForm: boolean;
  submitLabel: string;
};

const DOCUMENT_NAMES = { government_id: "government ID", bank_statement: "bank statement" } as const;

export function verificationView(status: VerificationStatus): VerificationView {
  const base = { showForm: false, submitLabel: "Submit business details" };
  switch (status.status) {
    case "not_submitted":
      return {
        ...base,
        title: "Verify your business",
        badge: { label: "Not submitted", tone: "neutral" },
        showForm: true,
      };
    case "checking":
      return { ...base, title: "Verifying your business", badge: { label: "Checking", tone: "neutral" } };
    case "pending_staff_review":
      return {
        ...base,
        title: "Verification status",
        badge: { label: "Waiting for platform staff approval", tone: "warning" },
      };
    case "verified":
      return {
        ...base,
        title: "Verification status",
        badge: { label: "Verified", tone: "success" },
        alert: {
          tone: "success",
          heading: "Your business is verified.",
          body:
            status.method === "staff"
              ? `Platform staff approved it${status.decidedAt ? ` on ${formatDate(status.decidedAt)}` : ""}.`
              : "The automatic checks passed, so no staff action was needed.",
        },
      };
    case "rejected":
      return {
        title: "Verification status",
        badge: { label: "Rejected", tone: "danger" },
        alert: { tone: "danger", heading: "Reason for rejection", body: status.reason ?? "" },
        showForm: true,
        submitLabel: "Resubmit for verification",
      };
    case "action_needed": {
      const name = DOCUMENT_NAMES[status.reuploadKind ?? "government_id"];
      return {
        title: "Verify your business",
        badge: { label: "Action needed", tone: "warning" },
        alert: {
          tone: "warning",
          heading: `We could not read your ${name}.`,
          body: "Upload it again as a sharp, well-lit PDF, JPG or PNG with all four corners visible.",
        },
        showForm: true,
        submitLabel: "Upload document again",
      };
    }
  }
}
