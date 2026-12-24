import type {
  CheckResult,
  DocumentCheck,
  DocumentChecker,
  DocumentToCheck,
  SubmissionToCheck,
} from './document-checker';

const SIGNATURES = [
  Buffer.from('%PDF-'),
  Buffer.from([0xff, 0xd8, 0xff]),
  Buffer.from([0x89, 0x50, 0x4e, 0x47]),
];

const TAX_ID_FORMAT = /^(?=(?:.*[A-Za-z0-9]){6,})[A-Za-z0-9][A-Za-z0-9 \-]{5,29}$/;

/** In-house rule checks; a verification provider can replace this behind the port. */
export class LocalDocumentChecker implements DocumentChecker {
  async check(doc: DocumentToCheck): Promise<DocumentCheck> {
    const readable = SIGNATURES.some((sig) => doc.bytes.subarray(0, sig.length).equals(sig));
    return readable ? { outcome: 'pass' } : { outcome: 'unreadable', kind: doc.kind };
  }

  async checkSubmission(submission: SubmissionToCheck): Promise<CheckResult> {
    for (const doc of submission.documents) {
      const result = await this.check(doc);
      if (result.outcome === 'unreadable') return result;
    }
    if (submission.taxRegistrationApplies && !TAX_ID_FORMAT.test(submission.taxId?.trim() ?? '')) {
      return { outcome: 'fail', reasons: ['tax id format'] };
    }
    return { outcome: 'pass' };
  }
}
