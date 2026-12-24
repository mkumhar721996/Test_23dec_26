import {
  ForbiddenException,
  UnauthorizedException,
  UnprocessableEntityException,
  type ArgumentsHost,
  type ExecutionContext,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Actor } from '../auth/actor';
import { DocumentService } from './document.service';
import type { DocumentStore } from './document-store';
import { InMemorySellerRepository } from './in-memory-seller.repository';
import { InternalTokenGuard } from './internal-token.guard';
import { InternalVerificationController } from './internal-verification.controller';
import { InvalidTransitionFilter } from './invalid-transition.filter';
import { PlatformVerificationController } from './platform-verification.controller';
import { SellersController } from './sellers.controller';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { InvalidTransitionError } from './verification-state';
import { VerificationService } from './verification.service';

const pdf = Buffer.from('%PDF-1.7 scan');
const files = {
  governmentId: [{ originalname: 'id.pdf', buffer: pdf, mimetype: 'application/pdf' }],
  bankStatement: [{ originalname: 's.pdf', buffer: pdf, mimetype: 'application/pdf' }],
};
const body = {
  businessName: 'Harbor & Pine',
  region: 'CA-ON',
  contactName: 'Maria Okafor',
  contactEmail: 'maria@x.example',
  contactPhone: '+1 206 555 0142',
  address: '418 Harbor Way',
  bankAccount: '000123454821',
};
const newOwner: Actor = { userId: 'u1', email: 'maria@x.example', name: 'Maria Okafor', platformStaff: false };

describe('seller controllers', () => {
  let sellers: SellersController;
  let internal: InternalVerificationController;
  let platform: PlatformVerificationController;
  let staff: StaffController;
  let repo: InMemorySellerRepository;

  beforeEach(() => {
    repo = new InMemorySellerRepository();
    const store: DocumentStore = {
      put: vi.fn(async () => ({ key: 'k', storedAt: new Date() })),
      get: vi.fn(async () => pdf),
      delete: vi.fn(),
    };
    const verification = new VerificationService(repo, store);
    sellers = new SellersController(verification, new DocumentService(repo, store));
    internal = new InternalVerificationController(verification);
    platform = new PlatformVerificationController(verification);
    staff = new StaffController(new StaffService(repo));
  });

  it('lists regions with their tax flag', () => {
    expect(sellers.regions().find((r) => r.code === 'CA-ON')?.taxRegistration).toBe(true);
  });

  it('returns 422 with field errors when tax details are missing (AC8)', async () => {
    const call = sellers.submit(newOwner, body, files);
    await expect(call).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(call).rejects.toMatchObject({ response: { errors: { taxId: expect.any(String) } } });
  });

  it('runs the whole flow: submit, worker result, staff approval (AC3, AC4)', async () => {
    const submitted = await sellers.submit(newOwner, { ...body, taxId: 'CA 8231 5567 RT0001' }, files);
    const actor: Actor = { ...newOwner, sellerId: submitted.sellerId, role: 'owner' };

    const pending = await internal.pending();
    expect(pending).toHaveLength(1);
    await internal.result(submitted.sellerId!, { outcome: 'fail', reasons: ['tax id format'] });
    expect((await sellers.status(actor)).status).toBe('pending_staff_review');

    await expect(platform.approve(actor, submitted.sellerId!)).rejects.toBeInstanceOf(ForbiddenException);
    await platform.approve({ userId: 'p1', platformStaff: true }, submitted.sellerId!);
    expect((await sellers.status(actor)).method).toBe('staff');
  });

  it('rejects a malformed worker result with 422', async () => {
    await expect(internal.result('s1', { outcome: 'maybe' } as never)).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('refuses the staff role from adding a staff user (AC13)', async () => {
    const submitted = await sellers.submit(newOwner, { ...body, region: 'US-OR' }, files);
    const staffActor: Actor = { userId: 'u3', sellerId: submitted.sellerId, role: 'staff', platformStaff: false };
    await expect(
      staff.add(staffActor, { name: 'Dev', email: 'dev@x.example', role: 'staff' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lists staff users together with the signed-in user (AC7, AC10)', async () => {
    const submitted = await sellers.submit(newOwner, { ...body, region: 'US-OR' }, files);
    const actor: Actor = { ...newOwner, sellerId: submitted.sellerId, role: 'owner' };
    await staff.add(actor, { name: 'Dev Patel', email: 'dev@x.example', role: 'staff' });
    const listed = await staff.list(actor);
    expect(listed.staff.map((s) => s.email)).toEqual(['maria@x.example', 'dev@x.example']);
    expect(listed.me).toEqual({ name: 'Maria Okafor', role: 'owner' });
  });

  it('reports the storage review as pending unless recorded as approved (AC15)', async () => {
    const actor: Actor = { userId: 'u1', platformStaff: false };
    expect((await sellers.documents(actor)).storageReview).toBe('pending');
    process.env.STORAGE_SECURITY_REVIEW = 'approved';
    try {
      expect((await sellers.documents(actor)).storageReview).toBe('approved');
    } finally {
      delete process.env.STORAGE_SECURITY_REVIEW;
    }
  });

  it('maps an invalid transition to 409', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = { switchToHttp: () => ({ getResponse: () => ({ status }) }) } as unknown as ArgumentsHost;
    new InvalidTransitionFilter().catch(new InvalidTransitionError('verified', 'resubmit'), host);
    expect(status).toHaveBeenCalledWith(409);
  });
});

describe('InternalTokenGuard', () => {
  const contextFor = (authorization?: string) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ headers: { authorization } }) }),
    }) as unknown as ExecutionContext;

  it('accepts only the shared secret', () => {
    const guard = new InternalTokenGuard('fake-token');
    expect(guard.canActivate(contextFor('Bearer fake-token'))).toBe(true);
    expect(() => guard.canActivate(contextFor('Bearer other'))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(contextFor())).toThrow(UnauthorizedException);
  });

  it('refuses everything when no secret is configured', () => {
    expect(() => new InternalTokenGuard(undefined).canActivate(contextFor('Bearer '))).toThrow(
      UnauthorizedException,
    );
  });
});
