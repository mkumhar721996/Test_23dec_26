import { ForbiddenException, UnprocessableEntityException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Actor } from '../auth/actor';
import type { DocumentStore } from './document-store';
import { InMemorySellerRepository } from './in-memory-seller.repository';
import { InvalidTransitionError } from './verification-state';
import { VerificationService, type SubmissionInput } from './verification.service';

const pdf = Buffer.from('%PDF-1.7 scan');
const files = {
  governmentId: { originalname: 'id.pdf', buffer: pdf, mimetype: 'application/pdf' },
  bankStatement: { originalname: 'statement.pdf', buffer: pdf, mimetype: 'application/pdf' },
};

const input: SubmissionInput = {
  businessName: 'Harbor & Pine Outfitters',
  region: 'US-OR',
  contactName: 'Maria Okafor',
  contactEmail: 'maria@harborpine.example',
  contactPhone: '+1 206 555 0142',
  address: '418 Harbor Way, Astoria',
  bankAccount: '000123454821',
};

const newOwner: Actor = {
  userId: 'u1',
  name: 'Maria Okafor',
  email: 'maria@harborpine.example',
  platformStaff: false,
};
const platform: Actor = { userId: 'p1', platformStaff: true };

describe('VerificationService', () => {
  let repo: InMemorySellerRepository;
  let store: DocumentStore;
  let svc: VerificationService;
  let clock: Date;
  let actor: Actor;
  let sellerId: string;

  const register = async () => {
    const status = await svc.submit(newOwner, input, files);
    sellerId = status.sellerId!;
    actor = { ...newOwner, sellerId, role: 'owner' };
  };

  beforeEach(async () => {
    repo = new InMemorySellerRepository();
    let n = 0;
    store = {
      put: vi.fn(async () => ({ key: `k${++n}`, storedAt: new Date('2026-12-23T00:00:00Z') })),
      get: vi.fn(),
      delete: vi.fn(),
    };
    clock = new Date('2026-12-23T10:00:00Z');
    svc = new VerificationService(repo, store, { timeoutMinutes: 30, now: () => clock });
    await register();
  });

  it('registers the seller with its owner and moves to checking (AC1)', async () => {
    expect((await svc.getStatus(actor)).status).toBe('checking');
    const staff = await repo.listStaff(sellerId);
    expect(staff.map((s) => [s.email, s.role])).toEqual([['maria@harborpine.example', 'owner']]);
    expect(store.put).toHaveBeenCalledTimes(3);
  });

  it('does not keep the full bank account in the seller record', async () => {
    const seller = await repo.getSeller(sellerId);
    expect(seller?.bankAccountLast4).toBe('4821');
    expect(JSON.stringify(seller)).not.toContain('000123454821');
  });

  it('returns 422 with field errors and stores nothing (AC8)', async () => {
    const freshRepo = new InMemorySellerRepository();
    const freshStore = { put: vi.fn(), get: vi.fn(), delete: vi.fn() } as unknown as typeof store;
    const fresh = new VerificationService(freshRepo, freshStore);
    const call = fresh.submit(newOwner, { ...input, region: 'CA-ON' }, files);
    await expect(call).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(call).rejects.toMatchObject({
      response: { errors: { taxId: expect.stringContaining('Enter your tax ID') } },
    });
    expect(freshStore.put).not.toHaveBeenCalled();
    expect(await freshRepo.listSellersByStatus('checking')).toEqual([]);
  });

  it('rejects an upload that is not a PDF, JPEG or PNG, whatever type it declares', async () => {
    const fresh = new VerificationService(new InMemorySellerRepository(), store);
    const html = Buffer.from('<script>alert(1)</script>');
    const call = fresh.submit(newOwner, input, {
      ...files,
      governmentId: { originalname: 'id.pdf', buffer: html, mimetype: 'application/pdf' },
    });
    await expect(call).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(call).rejects.toMatchObject({
      response: { errors: { governmentId: expect.any(String) } },
    });
  });

  it('stores a server-chosen content type from the file bytes, not the declared one', async () => {
    const freshRepo = new InMemorySellerRepository();
    const fresh = new VerificationService(freshRepo, store);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
    const status = await fresh.submit(newOwner, input, {
      ...files,
      governmentId: { originalname: 'id.png', buffer: png, mimetype: 'text/html' },
    });
    const docs = await freshRepo.listDocuments(status.sellerId as string);
    expect(docs.find((d) => d.kind === 'government_id')?.contentType).toBe('image/png');
  });

  it('accepts a taxed region with a tax ID (AC9)', async () => {
    const fresh = new VerificationService(new InMemorySellerRepository(), store);
    const status = await fresh.submit(
      newOwner,
      { ...input, region: 'CA-ON', taxId: 'CA 8231 5567 RT0001' },
      files,
    );
    expect(status.status).toBe('checking');
  });

  it('verifies automatically when the checks pass (AC2)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'pass' });
    const status = await svc.getStatus(actor);
    expect(status.status).toBe('verified');
    expect(status.method).toBe('automatic');
  });

  it('waits for staff when a check fails on readable documents (AC3)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['tax id format'] });
    expect((await svc.getStatus(actor)).status).toBe('pending_staff_review');
  });

  it('asks for the unreadable document again (AC12)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'unreadable', kind: 'government_id' });
    const status = await svc.getStatus(actor);
    expect(status.status).toBe('action_needed');
    expect(status.reuploadKind).toBe('government_id');
  });

  it('lets platform staff approve a waiting seller (AC4)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['x'] });
    await svc.approve(platform, sellerId);
    const status = await svc.getStatus(actor);
    expect(status.status).toBe('verified');
    expect(status.method).toBe('staff');
    expect(status.decidedAt).toBeDefined();
  });

  it('refuses approval from a seller user or a non-staff actor (AC4)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['x'] });
    await expect(svc.approve(actor, sellerId)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(svc.reject(actor, sellerId, 'no')).rejects.toBeInstanceOf(ForbiddenException);
    expect((await svc.getStatus(actor)).status).toBe('pending_staff_review');
  });

  it('shows the rejection reason (AC5)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['x'] });
    await svc.reject(platform, sellerId, 'Bank statement too old');
    const status = await svc.getStatus(actor);
    expect(status.status).toBe('rejected');
    expect(status.reason).toBe('Bank statement too old');
  });

  it('requires a reason to reject', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['x'] });
    await expect(svc.reject(platform, sellerId, ' ')).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('does not expose failed-check reasons to the seller while waiting', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['tax id format'] });
    expect((await svc.getStatus(actor)).reason).toBeUndefined();
  });

  it('accepts a resubmission after rejection (AC6)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['x'] });
    await svc.reject(platform, sellerId, 'Bank statement too old');
    const status = await svc.submit(actor, { ...input, businessName: 'Harbor & Pine LLC' }, files);
    expect(status.status).toBe('checking');
    expect((await svc.getStatus(actor)).reason).toBeUndefined();
  });

  it('deletes the superseded bank account number on resubmission', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'fail', reasons: ['x'] });
    await svc.reject(platform, sellerId, 'Bank statement too old');
    const before = (await repo.listDocuments(sellerId)).filter((d) => d.kind === 'bank_account');
    await svc.submit(actor, { ...input, bankAccount: '000999991111' }, files);
    const after = (await repo.listDocuments(sellerId)).filter((d) => d.kind === 'bank_account');
    expect(after).toHaveLength(1);
    expect(after[0].id).not.toBe(before[0].id);
    expect(store.delete).toHaveBeenCalledWith(before[0].storageKey);
  });

  it('reuses stored documents when only one is uploaded again (AC12)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'unreadable', kind: 'government_id' });
    const status = await svc.submit(actor, input, { governmentId: files.governmentId });
    expect(status.status).toBe('checking');
  });

  it('refuses a resubmission from verified (AC6)', async () => {
    await svc.recordCheckResult(sellerId, { outcome: 'pass' });
    await expect(svc.submit(actor, input, files)).rejects.toBeInstanceOf(InvalidTransitionError);
  });

  it('refuses a resubmission from a manager', async () => {
    await expect(svc.submit({ ...actor, role: 'manager' }, input, files)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lists checking submissions for the worker with their documents', async () => {
    store.get = vi.fn(async () => pdf);
    const pending = await svc.listPendingChecks();
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ sellerId, taxRegistrationApplies: false });
    expect(pending[0].documents.map((d) => d.kind).sort()).toEqual(['bank_statement', 'government_id']);
    expect(Buffer.from(pending[0].documents[0].contentBase64, 'base64').equals(pdf)).toBe(true);
  });

  it('sends a submission stuck in checking to staff review after the timeout', async () => {
    clock = new Date('2026-12-23T10:31:00Z');
    expect(await svc.listPendingChecks()).toHaveLength(0);
    expect((await svc.getStatus(actor)).status).toBe('pending_staff_review');
  });

  it('refuses to register without a verified actor email, never using the contact email', async () => {
    const fresh = new InMemorySellerRepository();
    const noEmail: Actor = { userId: 'u9', platformStaff: false };
    const call = new VerificationService(fresh, store).submit(noEmail, input, files);
    await expect(call).rejects.toBeInstanceOf(ForbiddenException);
    expect(await fresh.findMembershipByEmail(input.contactEmail)).toBeUndefined();
  });

  it('does not abort the pending list when a seller changed state concurrently', async () => {
    store.get = vi.fn(async () => pdf);
    const real = repo.listSellersByStatus.bind(repo);
    // Stale read: another poll already moved this seller on.
    repo.listSellersByStatus = async (status) => {
      const stale = await real(status);
      await svc.recordCheckResult(sellerId, { outcome: 'pass' });
      return stale;
    };
    clock = new Date('2026-12-23T10:31:00Z');
    await expect(svc.listPendingChecks()).resolves.toEqual([]);
    expect((await svc.getStatus(actor)).status).toBe('verified');
  });

  it('does not overwrite a status that changed since it was read', async () => {
    const stale = (await repo.getSeller(sellerId))!;
    await svc.recordCheckResult(sellerId, { outcome: 'pass' });
    clock = new Date('2026-12-23T11:00:00Z');
    expect(await repo.updateSeller(sellerId, { status: 'pending_staff_review' }, stale.status)).toBe(false);
    expect((await svc.getStatus(actor)).status).toBe('verified');
  });
});
