export type DocumentKind = 'government_id' | 'bank_statement';

export type PendingCheck = {
  sellerId: string;
  taxId?: string;
  taxRegistrationApplies: boolean;
  documents: Array<{ kind: DocumentKind; contentBase64: string }>;
};

export type CheckResult =
  | { outcome: 'pass' }
  | { outcome: 'fail'; reasons: string[] }
  | { outcome: 'unreadable'; kind: DocumentKind };

/** Port: same rules as the Commerce API's local checker, replaceable by a provider. */
export interface DocumentChecker {
  checkSubmission(submission: PendingCheck, documents: Array<{ kind: DocumentKind; bytes: Buffer }>): Promise<CheckResult>;
}

/** The Commerce API, reached over HTTP: the worker has no database access (ADR-0002, ADR-0003). */
export interface CommerceApi {
  pending(): Promise<PendingCheck[]>;
  post(path: string, body: unknown): Promise<void>;
}

const SIGNATURES = [
  Buffer.from('%PDF-'),
  Buffer.from([0xff, 0xd8, 0xff]),
  Buffer.from([0x89, 0x50, 0x4e, 0x47]),
];
const TAX_ID_FORMAT = /^(?=(?:.*[A-Za-z0-9]){6,})[A-Za-z0-9][A-Za-z0-9 \-]{5,29}$/;

export class LocalDocumentChecker implements DocumentChecker {
  async checkSubmission(
    submission: PendingCheck,
    documents: Array<{ kind: DocumentKind; bytes: Buffer }>,
  ): Promise<CheckResult> {
    for (const doc of documents) {
      const readable = SIGNATURES.some((sig) => doc.bytes.subarray(0, sig.length).equals(sig));
      if (!readable) return { outcome: 'unreadable', kind: doc.kind };
    }
    if (submission.taxRegistrationApplies && !TAX_ID_FORMAT.test(submission.taxId?.trim() ?? '')) {
      return { outcome: 'fail', reasons: ['tax id format'] };
    }
    return { outcome: 'pass' };
  }
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export class VerificationPoller {
  constructor(
    private readonly api: CommerceApi,
    private readonly checker: DocumentChecker,
    private readonly log: (line: Record<string, unknown>) => void = (line) =>
      console.error(JSON.stringify(line)),
  ) {}

  /**
   * Checks every pending submission once. A failed call leaves the submission in
   * `checking`; the next poll picks it up again.
   */
  async poll(): Promise<{ posted: number; failed: number }> {
    let submissions: PendingCheck[];
    try {
      submissions = await this.api.pending();
    } catch (error) {
      this.log({ level: 'error', event: 'verification_poll_failed', step: 'pending', error: message(error) });
      return { posted: 0, failed: 1 };
    }
    let posted = 0;
    let failed = 0;
    for (const submission of submissions) {
      try {
        const documents = submission.documents.map((d) => ({
          kind: d.kind,
          bytes: Buffer.from(d.contentBase64, 'base64'),
        }));
        const result = await this.checker.checkSubmission(submission, documents);
        await this.api.post(`/internal/verifications/${submission.sellerId}/result`, result);
        posted++;
      } catch (error) {
        this.log({
          level: 'error',
          event: 'verification_poll_failed',
          step: 'check_or_post',
          sellerId: submission.sellerId,
          error: message(error),
        });
        failed++;
      }
    }
    return { posted, failed };
  }
}

export function createHttpApi(
  baseUrl: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): CommerceApi {
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const ensureOk = (response: Response, what: string) => {
    if (!response.ok) throw new Error(`${what} failed with ${response.status}`);
    return response;
  };
  return {
    async pending() {
      const response = ensureOk(
        await fetchImpl(`${baseUrl}/internal/verifications/pending`, { headers }),
        'Fetching pending verifications',
      );
      return (await response.json()) as PendingCheck[];
    },
    async post(path, body) {
      ensureOk(
        await fetchImpl(`${baseUrl}${path}`, { method: 'POST', headers, body: JSON.stringify(body) }),
        `POST ${path}`,
      );
    },
  };
}
