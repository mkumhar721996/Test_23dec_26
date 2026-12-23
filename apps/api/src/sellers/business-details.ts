import { listRegions, taxRegistrationApplies } from './tax-regions';

export type BusinessDetailsInput = {
  businessName: string;
  region: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  /** File name of the uploaded government ID document. */
  governmentId: string;
  bankAccount: string;
  /** File name of the uploaded bank statement. */
  bankStatement: string;
  taxId?: string;
};

export type ValidationResult = { ok: boolean; errors: Record<string, string> };

const REQUIRED: Array<[keyof BusinessDetailsInput, string]> = [
  ['businessName', 'Enter your business name.'],
  ['contactName', 'Enter a contact name.'],
  ['contactEmail', 'Enter a contact email.'],
  ['contactPhone', 'Enter a contact phone number.'],
  ['address', 'Enter your business address.'],
  ['governmentId', 'Upload your government ID as a PDF, JPG or PNG.'],
  ['bankAccount', 'Enter your bank account number or IBAN.'],
  ['bankStatement', 'Upload a bank statement as a PDF, JPG or PNG.'],
];

export const TAX_ID_REQUIRED = 'Enter your tax ID. It is required where tax registration applies.';

export function validateBusinessDetails(input: BusinessDetailsInput): ValidationResult {
  const errors: Record<string, string> = {};
  for (const [field, message] of REQUIRED) {
    if (!String(input[field] ?? '').trim()) errors[field] = message;
  }
  if (!errors.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.contactEmail)) {
    errors.contactEmail = 'Enter an email address like name@example.com.';
  }
  if (!listRegions().some((r) => r.code === input.region)) {
    errors.region = 'Choose your region.';
  } else if (taxRegistrationApplies(input.region) && !input.taxId?.trim()) {
    errors.taxId = TAX_ID_REQUIRED;
  }
  return { ok: Object.keys(errors).length === 0, errors };
}
