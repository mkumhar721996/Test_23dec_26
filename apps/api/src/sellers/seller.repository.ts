import type { StaffRole } from './roles';
import type { VerificationMethod, VerificationStatus } from './verification-state';

export type DocumentKind = 'government_id' | 'bank_statement' | 'bank_account';

export type Seller = {
  id: string;
  region: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  taxId?: string;
  bankAccountLast4: string;
  status: VerificationStatus;
  /** Rejection reason when rejected; failed-check reasons when waiting for staff. */
  statusReason?: string;
  /** The document to upload again when status is action_needed. */
  reuploadKind?: DocumentKind;
  method?: VerificationMethod;
  submittedAt?: Date;
  decidedAt?: Date;
};

export type SellerStaffUser = {
  sellerId: string;
  name: string;
  email: string;
  role: StaffRole;
  addedAt: Date;
};

export type SellerDocument = {
  id: string;
  sellerId: string;
  kind: DocumentKind;
  storageKey: string;
  storedAt: Date;
  contentType: string;
};

export interface SellerRepository {
  createSeller(seller: Seller): Promise<void>;
  /** With `expectedStatus`, only updates while the seller still has it; returns whether it did. */
  updateSeller(
    id: string,
    patch: Partial<Omit<Seller, 'id'>>,
    expectedStatus?: VerificationStatus,
  ): Promise<boolean>;
  getSeller(id: string): Promise<Seller | undefined>;
  listSellersByStatus(status: VerificationStatus): Promise<Seller[]>;
  addStaff(user: SellerStaffUser): Promise<void>;
  listStaff(sellerId: string): Promise<SellerStaffUser[]>;
  findMembershipByEmail(email: string): Promise<{ sellerId: string; role: StaffRole } | undefined>;
  addDocument(doc: SellerDocument): Promise<void>;
  getDocument(id: string): Promise<SellerDocument | undefined>;
  deleteDocument(id: string): Promise<void>;
  listDocuments(sellerId: string): Promise<SellerDocument[]>;
}

export const SELLER_REPOSITORY = Symbol('SELLER_REPOSITORY');
