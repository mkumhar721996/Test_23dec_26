import type { Region } from "./api-client";

export type FormValues = {
  businessName: string;
  region: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  bankAccount: string;
  taxId: string;
  hasGovernmentId: boolean;
  hasBankStatement: boolean;
};

export const TAX_ID_REQUIRED = "Enter your tax ID. It is required where tax registration applies.";

export function fieldsFor(regions: Region[], regionCode: string): { showTaxId: boolean } {
  return { showTaxId: regions.find((r) => r.code === regionCode)?.taxRegistration ?? false };
}

const REQUIRED_TEXT: Array<[keyof FormValues, string]> = [
  ["businessName", "Enter your business name."],
  ["contactName", "Enter a contact name."],
  ["contactEmail", "Enter a contact email."],
  ["contactPhone", "Enter a contact phone number."],
  ["address", "Enter your business address."],
  ["bankAccount", "Enter your bank account number or IBAN."],
];

/** Mirrors the API rules so errors show before submitting; the API stays the authority. */
export function clientErrors(regions: Region[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [field, message] of REQUIRED_TEXT) {
    if (!String(values[field]).trim()) errors[field] = message;
  }
  if (!errors.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contactEmail)) {
    errors.contactEmail = "Enter an email address like name@example.com.";
  }
  if (!values.hasGovernmentId) errors.governmentId = "Upload your government ID as a PDF, JPG or PNG.";
  if (!values.hasBankStatement) errors.bankStatement = "Upload a bank statement as a PDF, JPG or PNG.";
  if (fieldsFor(regions, values.region).showTaxId && !values.taxId.trim()) errors.taxId = TAX_ID_REQUIRED;
  return errors;
}
