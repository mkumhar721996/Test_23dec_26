import {
  ForbiddenException,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Actor } from '../auth/actor';
import { DOCUMENT_STORE, type DocumentStore } from './document-store';
import { isViewable, retentionCutoff } from './retention';
import { SELLER_REPOSITORY, type DocumentKind, type SellerRepository } from './seller.repository';

export type DocumentSummary = {
  id: string;
  kind: DocumentKind;
  storedAt: string;
  viewableUntil: string;
  expired: boolean;
};

const LISTED_KINDS: DocumentKind[] = ['government_id', 'bank_statement'];

@Injectable()
export class DocumentService {
  constructor(
    @Inject(SELLER_REPOSITORY) private readonly repo: SellerRepository,
    @Inject(DOCUMENT_STORE) private readonly store: DocumentStore,
  ) {}

  async list(actor: Actor, now: Date): Promise<DocumentSummary[]> {
    if (!actor.sellerId) return [];
    const docs = await this.repo.listDocuments(actor.sellerId);
    return docs
      .filter((d) => LISTED_KINDS.includes(d.kind))
      .map((d) => ({
        id: d.id,
        kind: d.kind,
        storedAt: d.storedAt.toISOString(),
        viewableUntil: retentionCutoff(d.storedAt).toISOString(),
        expired: !isViewable(d.storedAt, now),
      }));
  }

  async view(actor: Actor, documentId: string, now: Date) {
    const doc = await this.repo.getDocument(documentId);
    if (!doc) throw new NotFoundException('Document not found.');
    if (!actor.platformStaff && actor.sellerId !== doc.sellerId) {
      throw new ForbiddenException('You do not have access to this document.');
    }
    if (doc.kind === 'bank_account' && !actor.platformStaff && actor.role !== 'owner') {
      throw new ForbiddenException('Only the account owner can view bank details.');
    }
    if (!isViewable(doc.storedAt, now)) {
      throw new GoneException(
        'This document is no longer available to view. Documents are kept for 10 years, 10 months and 1 day under the platform data retention policy.',
      );
    }
    return { bytes: await this.store.get(doc.storageKey), contentType: doc.contentType };
  }
}
