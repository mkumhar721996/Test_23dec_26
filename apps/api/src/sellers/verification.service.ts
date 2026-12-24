import { randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Actor } from '../auth/actor';
import { validateBusinessDetails, type BusinessDetailsInput } from './business-details';
import { DOCUMENT_STORE, type DocumentStore } from './document-store';
import type { CheckResult } from './document-checker';
import { sniffContentType } from './document-type';
import {
  SELLER_REPOSITORY,
  type DocumentKind,
  type Seller,
  type SellerDocument,
  type SellerRepository,
} from './seller.repository';
import { taxRegistrationApplies } from './tax-regions';
import {
  InvalidTransitionError,
  transition,
  type VerificationEvent,
  type VerificationMethod,
  type VerificationStatus,
} from './verification-state';

export type SubmissionInput = Omit<BusinessDetailsInput, 'governmentId' | 'bankStatement'>;

export type UploadedFile = { originalname: string; buffer: Buffer; mimetype: string };
export type SubmissionFiles = { governmentId?: UploadedFile; bankStatement?: UploadedFile };

export type VerificationOptions = { timeoutMinutes: number; now: () => Date };
export const VERIFICATION_OPTIONS = Symbol('VERIFICATION_OPTIONS');

export type VerificationStatusView = {
  sellerId?: string;
  status: VerificationStatus;
  method?: VerificationMethod;
  decidedAt?: string;
  submittedAt?: string;
  reason?: string;
  reuploadKind?: DocumentKind;
  details?: Omit<SubmissionInput, 'bankAccount'>;
};

export type PendingCheck = {
  sellerId: string;
  taxId?: string;
  taxRegistrationApplies: boolean;
  documents: Array<{ kind: DocumentKind; contentBase64: string }>;
};

const CHECKED_KINDS: DocumentKind[] = ['government_id', 'bank_statement'];

@Injectable()
export class VerificationService {
  private readonly options: VerificationOptions;
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    @Inject(SELLER_REPOSITORY) private readonly repo: SellerRepository,
    @Inject(DOCUMENT_STORE) private readonly store: DocumentStore,
    @Optional() @Inject(VERIFICATION_OPTIONS) options?: Partial<VerificationOptions>,
  ) {
    this.options = { timeoutMinutes: 30, now: () => new Date(), ...options };
  }

  async submit(
    actor: Actor,
    input: SubmissionInput,
    files: SubmissionFiles,
  ): Promise<VerificationStatusView> {
    if (!actor.sellerId && !actor.email) {
      throw new ForbiddenException('Sign in with a verified email address to register a seller.');
    }
    const existing = actor.sellerId ? await this.repo.getSeller(actor.sellerId) : undefined;
    if (actor.sellerId) {
      if (actor.role !== 'owner') {
        throw new ForbiddenException('Only the account owner can submit business details.');
      }
      if (!existing) throw new NotFoundException('Seller not found.');
    }
    const next = transition(existing?.status ?? 'not_submitted', {
      type: existing ? 'resubmit' : 'submit',
    });

    const previousDocs = existing ? await this.repo.listDocuments(existing.id) : [];
    const stored = latestByKind(previousDocs);
    const validation = validateBusinessDetails({
      ...input,
      governmentId: files.governmentId?.originalname ?? (stored.government_id ? 'stored' : ''),
      bankStatement: files.bankStatement?.originalname ?? (stored.bank_statement ? 'stored' : ''),
    });
    const errors: Record<string, string> = validation.ok ? {} : { ...validation.errors };
    for (const field of ['governmentId', 'bankStatement'] as const) {
      const file = files[field];
      if (file && !sniffContentType(file.buffer)) {
        errors[field] = 'Upload a PDF, JPG or PNG file.';
      }
    }
    if (Object.keys(errors).length > 0) throw new UnprocessableEntityException({ errors });

    const now = this.options.now();
    const sellerId = existing?.id ?? randomUUID();
    const details: Omit<Seller, 'id'> = {
      region: input.region,
      businessName: input.businessName,
      contactName: input.contactName,
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
      address: input.address,
      taxId: taxRegistrationApplies(input.region) ? input.taxId?.trim() : undefined,
      bankAccountLast4: input.bankAccount.replace(/\s/g, '').slice(-4),
      status: next.status,
      statusReason: undefined,
      reuploadKind: undefined,
      method: undefined,
      submittedAt: now,
      decidedAt: undefined,
    };
    // Encrypt and store the files before any seller row exists, so a storage failure leaves nothing
    // behind and the retry does not create a second seller.
    const written = await Promise.all([
      files.governmentId && this.writeDocument(sellerId, 'government_id', files.governmentId),
      files.bankStatement && this.writeDocument(sellerId, 'bank_statement', files.bankStatement),
      // Full account number: encrypted at rest like every document and readable by the owner and
      // platform staff only. A resubmission replaces it: superseded rows and files are deleted below.
      this.writeDocument(sellerId, 'bank_account', {
        originalname: 'bank-account.txt',
        buffer: Buffer.from(input.bankAccount),
        mimetype: 'text/plain',
      }),
    ]);
    if (existing) {
      if (!(await this.repo.updateSeller(sellerId, details, existing.status))) {
        throw new InvalidTransitionError(existing.status, 'resubmit');
      }
    } else {
      await this.repo.createSeller({ id: sellerId, ...details });
      await this.repo.addStaff({
        sellerId,
        name: actor.name ?? input.contactName,
        email: actor.email!,
        role: 'owner',
        addedAt: now,
      });
    }

    for (const doc of written) if (doc) await this.repo.addDocument(doc);
    for (const old of previousDocs.filter((d) => d.kind === 'bank_account')) {
      await this.repo.deleteDocument(old.id);
      await this.store.delete(old.storageKey);
    }
    return this.view({ id: sellerId, ...details });
  }

  async recordCheckResult(sellerId: string, result: CheckResult): Promise<void> {
    const seller = await this.requireSeller(sellerId);
    if (result.outcome === 'pass') {
      await this.apply(seller, { type: 'checkPassed' });
    } else if (result.outcome === 'fail') {
      await this.apply(seller, { type: 'checkFailed' }, { statusReason: result.reasons.join('; ') });
    } else {
      await this.apply(seller, { type: 'documentUnreadable' }, { reuploadKind: result.kind });
    }
  }

  async approve(actor: Actor, sellerId: string): Promise<void> {
    this.requirePlatformStaff(actor);
    await this.apply(await this.requireSeller(sellerId), { type: 'staffApprove' });
  }

  async reject(actor: Actor, sellerId: string, reason: string): Promise<void> {
    this.requirePlatformStaff(actor);
    if (!reason?.trim()) {
      throw new UnprocessableEntityException({ errors: { reason: 'Enter a reason for rejection.' } });
    }
    await this.apply(await this.requireSeller(sellerId), { type: 'staffReject', reason });
  }

  async getStatus(actor: Actor): Promise<VerificationStatusView> {
    const seller = actor.sellerId ? await this.repo.getSeller(actor.sellerId) : undefined;
    return seller ? this.view(seller, true) : { status: 'not_submitted' };
  }

  /** Submissions waiting for the worker; stale ones go to staff review so no seller waits forever. */
  async listPendingChecks(): Promise<PendingCheck[]> {
    const now = this.options.now();
    const cutoff = now.getTime() - this.options.timeoutMinutes * 60_000;
    const pending: PendingCheck[] = [];
    for (const seller of await this.repo.listSellersByStatus('checking')) {
      if ((seller.submittedAt?.getTime() ?? 0) < cutoff) {
        try {
          this.logger.warn(
            JSON.stringify({
              event: 'verification_check_timeout',
              sellerId: seller.id,
              minutesWaiting: Math.round((now.getTime() - (seller.submittedAt?.getTime() ?? 0)) / 60_000),
            }),
          );
          await this.apply(seller, { type: 'checkFailed' }, { statusReason: 'Automatic check timed out' });
        } catch (error) {
          // Another poll or a result already moved this seller on; it is no longer ours to check.
          if (!(error instanceof InvalidTransitionError)) throw error;
        }
        continue;
      }
      const docs = latestByKind(await this.repo.listDocuments(seller.id));
      pending.push({
        sellerId: seller.id,
        taxId: seller.taxId,
        taxRegistrationApplies: taxRegistrationApplies(seller.region),
        documents: await Promise.all(
          CHECKED_KINDS.flatMap((kind) => (docs[kind] ? [docs[kind]] : [])).map(async (doc) => ({
            kind: doc.kind,
            contentBase64: (await this.store.get(doc.storageKey)).toString('base64'),
          })),
        ),
      });
    }
    return pending;
  }

  private async writeDocument(
    sellerId: string,
    kind: DocumentKind,
    file: UploadedFile,
  ): Promise<SellerDocument> {
    const { key, storedAt } = await this.store.put(sellerId, kind, file.buffer);
    return {
      id: randomUUID(),
      sellerId,
      kind,
      storageKey: key,
      storedAt,
      contentType:
        kind === 'bank_account' ? 'text/plain' : (sniffContentType(file.buffer) ?? 'application/octet-stream'),
    };
  }

  private async apply(seller: Seller, event: VerificationEvent, extra: Partial<Seller> = {}) {
    const next = transition(seller.status, event);
    const decided = next.status === 'verified' || next.status === 'rejected';
    const updated = await this.repo.updateSeller(
      seller.id,
      {
        status: next.status,
        method: next.method,
        statusReason: next.reason ?? extra.statusReason,
        reuploadKind: extra.reuploadKind,
        decidedAt: decided ? this.options.now() : undefined,
      },
      seller.status,
    );
    if (!updated) throw new InvalidTransitionError(seller.status, event.type);
    this.logger.log(
      JSON.stringify({
        event: 'verification_transition',
        sellerId: seller.id,
        from: seller.status,
        to: next.status,
        method: next.method,
      }),
    );
  }

  private async requireSeller(id: string): Promise<Seller> {
    const seller = await this.repo.getSeller(id);
    if (!seller) throw new NotFoundException('Seller not found.');
    return seller;
  }

  private requirePlatformStaff(actor: Actor) {
    if (!actor.platformStaff) throw new ForbiddenException('Only platform staff can do this.');
  }

  private view(seller: Seller, withDetails = false): VerificationStatusView {
    const { bankAccountLast4: _last4, id, ...rest } = seller;
    return {
      sellerId: id,
      status: seller.status,
      method: seller.method,
      decidedAt: seller.decidedAt?.toISOString(),
      submittedAt: seller.submittedAt?.toISOString(),
      reason: seller.status === 'rejected' ? seller.statusReason : undefined,
      reuploadKind: seller.status === 'action_needed' ? seller.reuploadKind : undefined,
      details: withDetails
        ? {
            businessName: rest.businessName,
            region: rest.region,
            contactName: rest.contactName,
            contactEmail: rest.contactEmail,
            contactPhone: rest.contactPhone,
            address: rest.address,
            taxId: rest.taxId,
          }
        : undefined,
    };
  }
}

function latestByKind(docs: SellerDocument[]): Partial<Record<DocumentKind, SellerDocument>> {
  const latest: Partial<Record<DocumentKind, SellerDocument>> = {};
  for (const doc of docs) {
    const current = latest[doc.kind];
    if (!current || doc.storedAt >= current.storedAt) latest[doc.kind] = doc;
  }
  return latest;
}
