import type { DocumentKind } from './seller.repository';

export type DocumentToCheck = { kind: DocumentKind; bytes: Buffer };

export type DocumentCheck = { outcome: 'pass' } | { outcome: 'unreadable'; kind: DocumentKind };

export type CheckResult =
  | { outcome: 'pass' }
  | { outcome: 'fail'; reasons: string[] }
  | { outcome: 'unreadable'; kind: DocumentKind };

export type SubmissionToCheck = {
  documents: DocumentToCheck[];
  taxId?: string;
  taxRegistrationApplies: boolean;
};

/** Port: a real government ID / tax verification provider can replace the local rules. */
export interface DocumentChecker {
  check(doc: DocumentToCheck): Promise<DocumentCheck>;
  checkSubmission(submission: SubmissionToCheck): Promise<CheckResult>;
}
