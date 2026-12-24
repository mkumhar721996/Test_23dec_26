import { ForbiddenException, GoneException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Actor } from '../auth/actor';
import { DocumentService } from './document.service';
import type { DocumentStore } from './document-store';
import { InMemorySellerRepository } from './in-memory-seller.repository';

const now = new Date('2026-12-23T00:00:00Z');
const owner: Actor = { userId: 'u1', sellerId: 's1', role: 'owner', platformStaff: false };
const other: Actor = { userId: 'u2', sellerId: 's2', role: 'owner', platformStaff: false };
const platform: Actor = { userId: 'p1', platformStaff: true };

describe('DocumentService', () => {
  let repo: InMemorySellerRepository;
  let store: DocumentStore & { get: ReturnType<typeof vi.fn> };
  let svc: DocumentService;

  beforeEach(async () => {
    repo = new InMemorySellerRepository();
    store = {
      put: vi.fn(),
      get: vi.fn(async () => Buffer.from('plain')),
      delete: vi.fn(),
    };
    svc = new DocumentService(repo, store);
    await repo.addDocument({
      id: 'fresh',
      sellerId: 's1',
      kind: 'government_id',
      storageKey: 'k1',
      storedAt: new Date('2026-12-01T00:00:00Z'),
      contentType: 'application/pdf',
    });
    await repo.addDocument({
      id: 'expired',
      sellerId: 's1',
      kind: 'bank_statement',
      storageKey: 'k2',
      storedAt: new Date('2016-02-10T00:00:00Z'),
      contentType: 'application/pdf',
    });
  });

  it('returns decrypted bytes to the owning seller and to platform staff', async () => {
    expect((await svc.view(owner, 'fresh', now)).bytes.toString()).toBe('plain');
    expect((await svc.view(platform, 'fresh', now)).contentType).toBe('application/pdf');
  });

  it('refuses another seller\'s user (AC15)', async () => {
    await expect(svc.view(other, 'fresh', now)).rejects.toBeInstanceOf(ForbiddenException);
    expect(store.get).not.toHaveBeenCalled();
  });

  it('refuses an actor with no seller and no platform role', async () => {
    await expect(
      svc.view({ userId: 'x', platformStaff: false }, 'fresh', now),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('answers 410 Gone past the retention cut-off and never reads the file (AC11)', async () => {
    await expect(svc.view(platform, 'expired', now)).rejects.toMatchObject({ status: 410 });
    await expect(svc.view(platform, 'expired', now)).rejects.toBeInstanceOf(GoneException);
    expect(store.get).not.toHaveBeenCalled();
  });

  it('releases the bank account document only to the seller owner and platform staff', async () => {
    await repo.addDocument({
      id: 'bank',
      sellerId: 's1',
      kind: 'bank_account',
      storageKey: 'k3',
      storedAt: new Date('2026-12-01T00:00:00Z'),
      contentType: 'text/plain',
    });
    const manager: Actor = { userId: 'u3', sellerId: 's1', role: 'manager', platformStaff: false };
    await expect(svc.view(manager, 'bank', now)).rejects.toBeInstanceOf(ForbiddenException);
    expect(store.get).not.toHaveBeenCalled();
    expect((await svc.view(owner, 'bank', now)).bytes.toString()).toBe('plain');
    expect((await svc.view(platform, 'bank', now)).bytes.toString()).toBe('plain');
  });

  it('answers 404 for an unknown document', async () => {
    await expect(svc.view(owner, 'nope', now)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lists the seller documents with their viewable-until state', async () => {
    const docs = await svc.list(owner, now);
    expect(docs.map((d) => [d.id, d.expired])).toEqual([
      ['fresh', false],
      ['expired', true],
    ]);
    expect(docs[0].viewableUntil).toBe('2037-10-02T00:00:00.000Z');
  });
});
