import type { DocumentKind } from './seller.repository';

export interface DocumentStore {
  put(sellerId: string, kind: DocumentKind, bytes: Buffer): Promise<{ key: string; storedAt: Date }>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

export const DOCUMENT_STORE = Symbol('DOCUMENT_STORE');
