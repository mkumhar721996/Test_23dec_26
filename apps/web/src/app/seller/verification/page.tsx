"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiError, sellersApi, type Region, type VerificationStatus } from "@/lib/sellers/api-client";
import { clientErrors } from "@/lib/sellers/business-form";
import { verificationView } from "@/lib/sellers/verification-view";
import { StatusTimeline } from "./status-timeline";
import { VerificationForm, type UploadedFiles } from "./verification-form";

const POLL_MS = 5000;
const UNREADABLE_FILE = "Unreadable file. Choose a new upload.";

export default function VerificationPage() {
  const [regions, setRegions] = useState<Region[]>([]);
  const [status, setStatus] = useState<VerificationStatus>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [region, setRegion] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitFailure, setSubmitFailure] = useState<string>();

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      const [regionList, current] = await Promise.all([sellersApi.regions(), sellersApi.verification()]);
      setRegions(regionList);
      setStatus(current);
      setRegion((r) => r || current.details?.region || regionList[0]?.code || "");
      if (current.status === "action_needed") {
        setErrors(current.reuploadKind ? { [camel(current.reuploadKind)]: UNREADABLE_FILE } : {});
      }
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // While the Background Worker runs the checks, follow the outcome.
  const checking = status?.status === "checking";
  useEffect(() => {
    if (!checking) return;
    const timer = setInterval(() => {
      sellersApi.verification().then(setStatus, () => undefined);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [checking]);

  if (loadFailed) {
    return (
      <div className="container stack-lg">
        <div className="alert alert-danger" role="alert">
          <strong>Verification status did not load.</strong> Check your connection and try again.
          <div style={{ marginTop: "var(--space-2)" }}>
            <button className="btn btn-secondary btn-sm" onClick={() => void load()}>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!status) {
    return (
      <div className="container stack-lg">
        <div className="card stack" aria-busy="true">
          <div className="skeleton" />
          <div className="skeleton" style={{ width: "70%" }} />
          <div className="skeleton" style={{ width: "50%" }} />
        </div>
      </div>
    );
  }

  const view = verificationView(status);
  const hasErrors = Object.keys(errors).length > 0;
  const taxApplies = regions.find((r) => r.code === region)?.taxRegistration ?? false;
  const stored = status.status !== "not_submitted";

  async function submit(
    values: Parameters<React.ComponentProps<typeof VerificationForm>["onSubmit"]>[0],
    files: UploadedFiles,
  ) {
    const found = clientErrors(regions, {
      ...values,
      hasGovernmentId: stored || Boolean(files.governmentId),
      hasBankStatement: stored || Boolean(files.bankStatement),
    });
    if (status?.status === "action_needed" && status.reuploadKind) {
      const key = camel(status.reuploadKind);
      if (!files[key]) found[key] = UNREADABLE_FILE;
    }
    setErrors(found);
    setSubmitFailure(undefined);
    if (Object.keys(found).length > 0) return;

    const body = new FormData();
    for (const [key, value] of Object.entries(values)) body.append(key, value);
    if (files.governmentId) body.append("governmentId", files.governmentId);
    if (files.bankStatement) body.append("bankStatement", files.bankStatement);
    setSubmitting(true);
    try {
      setStatus(await sellersApi.submitVerification(body));
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) setErrors(error.errors);
      else setSubmitFailure(error instanceof Error ? error.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const taxOnly = hasErrors && Object.keys(errors).length === 1 && errors.taxId;

  return (
    <div className="container stack-lg">
      <div className="stack-lg">
        <div className="page-head">
          <h1>{view.title}</h1>
          {view.showForm && hasErrors && status.status === "not_submitted" ? (
            <span className="badge badge-danger">Not accepted</span>
          ) : (
            <span className={`badge badge-${view.badge.tone}`}>{view.badge.label}</span>
          )}
        </div>

        {submitFailure ? (
          <div className="alert alert-danger" role="alert">
            {submitFailure}
          </div>
        ) : null}

        {view.alert ? (
          <div className={`alert alert-${view.alert.tone}`} role={view.alert.tone === "success" ? "status" : "alert"}>
            <strong>{view.alert.heading}</strong>
            {status.status === "rejected" ? <br /> : " "}
            {view.alert.body}
          </div>
        ) : null}

        {status.status === "not_submitted" ? (
          hasErrors ? (
            <div className="alert alert-danger" role="alert">
              <strong>Business details not accepted.</strong>{" "}
              {taxOnly
                ? "Tax registration applies in your region. Enter your tax ID to continue; everything else you typed is kept."
                : "Check the fields marked below; everything else you typed is kept."}
            </div>
          ) : (
            <div className="alert alert-info" role="status">
              {taxApplies
                ? "Tax registration applies in your region, so tax details are required."
                : "Your region does not require tax registration, so tax details are not needed. Most sellers are verified within minutes, with no staff action."}
            </div>
          )
        ) : null}

        {status.status === "checking" ? (
          <div className="card stack" aria-busy="true" role="status">
            <div className="cluster">
              <span className="spinner" aria-hidden="true" />
              <strong>Running automatic checks</strong>
            </div>
            <div className="skeleton" style={{ width: "70%" }} />
            <div className="skeleton" style={{ width: "50%" }} />
            <div className="skeleton" style={{ width: "60%" }} />
            <p className="text-muted text-sm">This usually takes under a minute. You can leave this page.</p>
          </div>
        ) : null}

        {status.status === "pending_staff_review" ? (
          <div className="card stack">
            <p>
              One of your documents did not pass the automatic checks, so a platform staff member will review it.
              You do not need to do anything. We expect a decision within 2 business days.
            </p>
            <StatusTimeline submittedAt={status.submittedAt} />
          </div>
        ) : null}

        {status.status === "verified" ? (
          <div className="card stack">
            <p>You can now add staff users and start listing products.</p>
            <div className="cluster">
              <Link className="btn btn-primary" href="/seller/staff">
                Add staff users
              </Link>
            </div>
          </div>
        ) : null}

        {view.showForm ? (
          <div className="stack">
            {status.status === "rejected" ? <h2>Correct your details</h2> : null}
            {submitting ? (
              <div className="card stack" aria-busy="true" role="status">
                <div className="cluster">
                  <span className="spinner" aria-hidden="true" />
                  <strong>Sending your business details</strong>
                </div>
                <div className="skeleton" style={{ width: "70%" }} />
                <div className="skeleton" style={{ width: "50%" }} />
                <div className="skeleton" style={{ width: "60%" }} />
              </div>
            ) : null}
            {/* Kept mounted while sending so typed values survive a failed attempt. */}
            <div hidden={submitting}>
              <VerificationForm
                regions={regions}
                status={status}
                region={region}
                errors={errors}
                submitLabel={view.submitLabel}
                submitting={submitting}
                onRegionChange={setRegion}
                onSubmit={submit}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function camel(kind: "government_id" | "bank_statement"): "governmentId" | "bankStatement" {
  return kind === "government_id" ? "governmentId" : "bankStatement";
}
