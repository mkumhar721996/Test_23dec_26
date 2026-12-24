import type { Pool } from 'pg';
import type { StaffRole } from './roles';
import type {
  Seller,
  SellerDocument,
  SellerRepository,
  SellerStaffUser,
} from './seller.repository';
import type { VerificationStatus } from './verification-state';

const SELLER_COLUMNS: Record<keyof Omit<Seller, 'id'>, string> = {
  region: 'region',
  businessName: 'business_name',
  contactName: 'contact_name',
  contactEmail: 'contact_email',
  contactPhone: 'contact_phone',
  address: 'address',
  taxId: 'tax_id',
  bankAccountLast4: 'bank_account_last4',
  status: 'status',
  statusReason: 'status_reason',
  reuploadKind: 'reupload_kind',
  method: 'verification_method',
  submittedAt: 'submitted_at',
  decidedAt: 'decided_at',
};

const SELLER_SELECT = `SELECT id, region, business_name, contact_name, contact_email, contact_phone, address,
  tax_id, bank_account_last4, status, status_reason, reupload_kind, verification_method, submitted_at, decided_at
  FROM sellers`;

type Row = Record<string, any>;

const toSeller = (r: Row): Seller => ({
  id: r.id,
  region: r.region,
  businessName: r.business_name,
  contactName: r.contact_name,
  contactEmail: r.contact_email,
  contactPhone: r.contact_phone,
  address: r.address,
  taxId: r.tax_id ?? undefined,
  bankAccountLast4: r.bank_account_last4,
  status: r.status,
  statusReason: r.status_reason ?? undefined,
  reuploadKind: r.reupload_kind ?? undefined,
  method: r.verification_method ?? undefined,
  submittedAt: r.submitted_at ?? undefined,
  decidedAt: r.decided_at ?? undefined,
});

export class PgSellerRepository implements SellerRepository {
  constructor(private readonly pool: Pool) {}

  async createSeller(seller: Seller) {
    const { id, ...rest } = seller;
    const keys = Object.keys(SELLER_COLUMNS) as Array<keyof typeof SELLER_COLUMNS>;
    await this.pool.query(
      `INSERT INTO sellers (id, ${keys.map((k) => SELLER_COLUMNS[k]).join(', ')})
       VALUES ($1, ${keys.map((_, i) => `$${i + 2}`).join(', ')})`,
      [id, ...keys.map((k) => rest[k] ?? null)],
    );
  }

  async updateSeller(
    id: string,
    patch: Partial<Omit<Seller, 'id'>>,
    expectedStatus?: VerificationStatus,
  ) {
    const keys = (Object.keys(patch) as Array<keyof typeof SELLER_COLUMNS>).filter(
      (k) => k in SELLER_COLUMNS,
    );
    if (keys.length === 0) return true;
    const values: unknown[] = [id, ...keys.map((k) => patch[k] ?? null)];
    let guard = '';
    if (expectedStatus) {
      values.push(expectedStatus);
      guard = ` AND status = $${values.length}`;
    }
    const result = await this.pool.query(
      `UPDATE sellers SET ${keys.map((k, i) => `${SELLER_COLUMNS[k]} = $${i + 2}`).join(', ')} WHERE id = $1${guard}`,
      values,
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getSeller(id: string) {
    const { rows } = await this.pool.query(`${SELLER_SELECT} WHERE id = $1`, [id]);
    return rows[0] ? toSeller(rows[0]) : undefined;
  }

  async listSellersByStatus(status: VerificationStatus) {
    const { rows } = await this.pool.query(`${SELLER_SELECT} WHERE status = $1 ORDER BY submitted_at`, [status]);
    return rows.map(toSeller);
  }

  async addStaff(user: SellerStaffUser) {
    await this.pool.query(
      'INSERT INTO seller_staff (seller_id, name, email, role, added_at) VALUES ($1, $2, $3, $4, $5)',
      [user.sellerId, user.name, user.email, user.role, user.addedAt],
    );
  }

  async listStaff(sellerId: string) {
    const { rows } = await this.pool.query(
      'SELECT seller_id, name, email, role, added_at FROM seller_staff WHERE seller_id = $1 ORDER BY added_at, email',
      [sellerId],
    );
    return rows.map(
      (r): SellerStaffUser => ({
        sellerId: r.seller_id,
        name: r.name,
        email: r.email,
        role: r.role,
        addedAt: r.added_at,
      }),
    );
  }

  async findMembershipByEmail(email: string): Promise<{ sellerId: string; role: StaffRole } | undefined> {
    const { rows } = await this.pool.query(
      'SELECT seller_id, role FROM seller_staff WHERE email = $1 LIMIT 1',
      [email],
    );
    return rows[0] ? { sellerId: rows[0].seller_id, role: rows[0].role } : undefined;
  }

  async addDocument(doc: SellerDocument) {
    await this.pool.query(
      'INSERT INTO seller_documents (id, seller_id, kind, storage_key, stored_at, content_type) VALUES ($1, $2, $3, $4, $5, $6)',
      [doc.id, doc.sellerId, doc.kind, doc.storageKey, doc.storedAt, doc.contentType],
    );
  }

  async getDocument(id: string) {
    const { rows } = await this.pool.query(
      'SELECT id, seller_id, kind, storage_key, stored_at, content_type FROM seller_documents WHERE id = $1',
      [id],
    );
    return rows[0] ? toDocument(rows[0]) : undefined;
  }

  async deleteDocument(id: string) {
    await this.pool.query('DELETE FROM seller_documents WHERE id = $1', [id]);
  }

  async listDocuments(sellerId: string) {
    const { rows } = await this.pool.query(
      'SELECT id, seller_id, kind, storage_key, stored_at, content_type FROM seller_documents WHERE seller_id = $1 ORDER BY stored_at',
      [sellerId],
    );
    return rows.map(toDocument);
  }
}

const toDocument = (r: Row): SellerDocument => ({
  id: r.id,
  sellerId: r.seller_id,
  kind: r.kind,
  storageKey: r.storage_key,
  storedAt: r.stored_at,
  contentType: r.content_type,
});
