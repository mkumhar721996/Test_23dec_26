import { describe, expect, it } from "vitest";
import { verificationView } from "@/lib/sellers/verification-view";

describe("verificationView", () => {
  it("shows the form for a seller who has not submitted", () => {
    const view = verificationView({ status: "not_submitted" });
    expect(view.badge).toEqual({ label: "Not submitted", tone: "neutral" });
    expect(view.showForm).toBe(true);
    expect(view.submitLabel).toBe("Submit business details");
  });

  it("shows checking without the form (AC2)", () => {
    const view = verificationView({ status: "checking" });
    expect(view.title).toBe("Verifying your business");
    expect(view.badge).toEqual({ label: "Checking", tone: "neutral" });
    expect(view.showForm).toBe(false);
  });

  it("shows waiting for staff approval (AC3)", () => {
    const view = verificationView({ status: "pending_staff_review" });
    expect(view.badge).toEqual({ label: "Waiting for platform staff approval", tone: "warning" });
    expect(view.showForm).toBe(false);
  });

  it("explains an automatic verification (AC2)", () => {
    const view = verificationView({ status: "verified", method: "automatic" });
    expect(view.badge).toEqual({ label: "Verified", tone: "success" });
    expect(view.alert?.body).toContain("automatic checks passed");
  });

  it("explains a staff approval with its date (AC4)", () => {
    const view = verificationView({
      status: "verified",
      method: "staff",
      decidedAt: "2026-12-24T09:00:00Z",
    });
    expect(view.alert?.body).toBe("Platform staff approved it on 24 Dec 2026.");
  });

  it("shows the rejection reason and the form to resubmit (AC5, AC6)", () => {
    const view = verificationView({ status: "rejected", reason: "Bank statement too old" });
    expect(view.badge).toEqual({ label: "Rejected", tone: "danger" });
    expect(view.alert?.heading).toBe("Reason for rejection");
    expect(view.alert?.body).toContain("Bank statement too old");
    expect(view.showForm).toBe(true);
    expect(view.submitLabel).toBe("Resubmit for verification");
  });

  it("asks for the unreadable document again (AC12)", () => {
    const view = verificationView({ status: "action_needed", reuploadKind: "government_id" });
    expect(view.badge).toEqual({ label: "Action needed", tone: "warning" });
    expect(view.alert?.heading).toBe("We could not read your government ID.");
    expect(view.submitLabel).toBe("Upload document again");
    expect(view.showForm).toBe(true);
  });
});
