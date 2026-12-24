import type { StaffRole } from './roles';
import type {
  Seller,
  SellerDocument,
  SellerRepository,
  SellerStaffUser,
} from './seller.repository';
import type { VerificationStatus } from './verification-state';

export class InMemorySellerRepository implements SellerRepository {
  private sellers = new Map<string, Seller>();
  private staff: SellerStaffUser[] = [];
  private documents: SellerDocument[] = [];

  async createSeller(seller: Seller) {
    this.sellers.set(seller.id, { ...seller });
  }

  async updateSeller(
    id: string,
    patch: Partial<Omit<Seller, 'id'>>,
    expectedStatus?: VerificationStatus,
  ) {
    const current = this.sellers.get(id);
    if (!current) throw new Error(`Unknown seller ${id}`);
    if (expectedStatus && current.status !== expectedStatus) return false;
    this.sellers.set(id, { ...current, ...patch });
    return true;
  }

  async getSeller(id: string) {
    const seller = this.sellers.get(id);
    return seller && { ...seller };
  }

  async listSellersByStatus(status: VerificationStatus) {
    return [...this.sellers.values()].filter((s) => s.status === status).map((s) => ({ ...s }));
  }

  async addStaff(user: SellerStaffUser) {
    if (this.staff.some((s) => s.sellerId === user.sellerId && s.email === user.email)) {
      throw new Error('duplicate staff email');
    }
    this.staff.push({ ...user });
  }

  async listStaff(sellerId: string) {
    return this.staff.filter((s) => s.sellerId === sellerId).map((s) => ({ ...s }));
  }

  async findMembershipByEmail(email: string): Promise<{ sellerId: string; role: StaffRole } | undefined> {
    const found = this.staff.find((s) => s.email === email);
    return found && { sellerId: found.sellerId, role: found.role };
  }

  async addDocument(doc: SellerDocument) {
    this.documents.push({ ...doc });
  }

  async getDocument(id: string) {
    const doc = this.documents.find((d) => d.id === id);
    return doc && { ...doc };
  }

  async deleteDocument(id: string) {
    this.documents = this.documents.filter((d) => d.id !== id);
  }

  async listDocuments(sellerId: string) {
    return this.documents.filter((d) => d.sellerId === sellerId).map((d) => ({ ...d }));
  }
}
