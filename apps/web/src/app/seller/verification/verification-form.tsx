"use client";

import { useState, type ReactNode } from "react";
import type { Region, VerificationStatus } from "@/lib/sellers/api-client";
import { fieldsFor, type FormValues } from "@/lib/sellers/business-form";

export type UploadedFiles = { governmentId?: File; bankStatement?: File };

type Props = {
  regions: Region[];
  status: VerificationStatus;
  region: string;
  errors: Record<string, string>;
  submitLabel: string;
  submitting: boolean;
  onRegionChange: (code: string) => void;
  onSubmit: (values: Omit<FormValues, "hasGovernmentId" | "hasBankStatement">, files: UploadedFiles) => void;
};

function Field(props: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: (a11y: Record<string, string | boolean | undefined>) => ReactNode;
}) {
  const { id, label, error, hint, children } = props;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      ) : hint ? (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export function VerificationForm({
  regions,
  status,
  region,
  errors,
  submitLabel,
  submitting,
  onRegionChange,
  onSubmit,
}: Props) {
  const details = status.details;
  const [text, setText] = useState({
    businessName: details?.businessName ?? "",
    contactName: details?.contactName ?? "",
    contactEmail: details?.contactEmail ?? "",
    contactPhone: details?.contactPhone ?? "",
    address: details?.address ?? "",
    bankAccount: "",
    taxId: details?.taxId ?? "",
  });
  const [files, setFiles] = useState<UploadedFiles>({});
  const set = (key: keyof typeof text) => (e: { target: { value: string } }) =>
    setText((current) => ({ ...current, [key]: e.target.value }));
  const { showTaxId } = fieldsFor(regions, region);
  const invalid = (key: string) => (errors[key] ? "input is-invalid" : "input");

  return (
    <form
      className="stack-lg"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...text, region }, files);
      }}
    >
      <fieldset>
        <legend>Business</legend>
        <div className="cols">
          <Field id="businessName" label="Business name" error={errors.businessName}>
            {(a) => <input className={invalid("businessName")} value={text.businessName} onChange={set("businessName")} {...a} />}
          </Field>
          <Field id="region" label="Region" error={errors.region}>
            {(a) => (
              <select className="select" value={region} onChange={(e) => onRegionChange(e.target.value)} {...a}>
                {regions.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.name} ({r.taxRegistration ? "tax registration applies" : "no tax registration"})
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Contact and address</legend>
        <div className="cols">
          <Field id="contactName" label="Contact name" error={errors.contactName}>
            {(a) => <input className={invalid("contactName")} value={text.contactName} onChange={set("contactName")} {...a} />}
          </Field>
          <Field id="contactEmail" label="Email" error={errors.contactEmail}>
            {(a) => <input className={invalid("contactEmail")} type="email" value={text.contactEmail} onChange={set("contactEmail")} {...a} />}
          </Field>
          <Field id="contactPhone" label="Phone" error={errors.contactPhone}>
            {(a) => <input className={invalid("contactPhone")} value={text.contactPhone} onChange={set("contactPhone")} {...a} />}
          </Field>
          <Field id="address" label="Business address" error={errors.address}>
            {(a) => <input className={invalid("address")} value={text.address} onChange={set("address")} {...a} />}
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Identity and bank</legend>
        <div className="cols">
          <Field id="governmentId" label="Government ID (PDF, JPG or PNG)" error={errors.governmentId}>
            {(a) => (
              <input
                className={invalid("governmentId")}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => setFiles((f) => ({ ...f, governmentId: e.target.files?.[0] }))}
                {...a}
              />
            )}
          </Field>
          <Field id="bankAccount" label="Bank account (IBAN or account number)" error={errors.bankAccount}>
            {(a) => <input className={invalid("bankAccount")} value={text.bankAccount} onChange={set("bankAccount")} autoComplete="off" {...a} />}
          </Field>
          <Field id="bankStatement" label="Bank statement" error={errors.bankStatement}>
            {(a) => (
              <input
                className={invalid("bankStatement")}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => setFiles((f) => ({ ...f, bankStatement: e.target.files?.[0] }))}
                {...a}
              />
            )}
          </Field>
        </div>
      </fieldset>

      {showTaxId ? (
        <fieldset>
          <legend>Tax details</legend>
          <Field id="taxId" label="Tax ID" error={errors.taxId} hint="Required where tax registration applies.">
            {(a) => <input className={invalid("taxId")} value={text.taxId} onChange={set("taxId")} {...a} />}
          </Field>
        </fieldset>
      ) : null}

      <div className="cluster">
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
