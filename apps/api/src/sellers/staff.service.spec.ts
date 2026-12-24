import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Actor } from '../auth/actor';
import { InMemorySellerRepository } from './in-memory-seller.repository';
import { StaffService } from './staff.service';

const at = new Date('2026-03-03T00:00:00Z');
const owner: Actor = {
  userId: 'u1',
  email: 'maria@x.example',
  sellerId: 's1',
  role: 'owner',
  platformStaff: false,
};
const manager: Actor = { ...owner, userId: 'u2', email: 'tomas@x.example', role: 'manager' };
const staff: Actor = { ...owner, userId: 'u3', email: 'priya@x.example', role: 'staff' };
const newUser = { name: 'Dev Patel', email: 'dev@x.example', role: 'staff' as const };

describe('StaffService', () => {
  let repo: InMemorySellerRepository;
  let svc: StaffService;

  beforeEach(async () => {
    repo = new InMemorySellerRepository();
    svc = new StaffService(repo, () => at);
    await repo.addStaff({ sellerId: 's1', name: 'Maria Okafor', email: 'maria@x.example', role: 'owner', addedAt: at });
    await repo.addStaff({ sellerId: 's1', name: 'Tomas Reyes', email: 'tomas@x.example', role: 'manager', addedAt: at });
    await repo.addStaff({ sellerId: 's1', name: 'Priya Nair', email: 'priya@x.example', role: 'staff', addedAt: at });
  });

  it('lets the owner add a second staff user and lists both (AC7)', async () => {
    const small = new InMemorySellerRepository();
    await small.addStaff({ sellerId: 's1', name: 'Maria Okafor', email: 'maria@x.example', role: 'owner', addedAt: at });
    const solo = new StaffService(small, () => at);
    await solo.add(owner, newUser);
    expect((await solo.list(owner)).map((s) => s.email)).toEqual(['maria@x.example', 'dev@x.example']);
  });

  it('shows every listed staff user with one of the three roles (AC10)', async () => {
    const list = await svc.list(owner);
    expect(list.map((s) => s.role)).toEqual(['owner', 'manager', 'staff']);
    expect(list.every((s) => ['owner', 'manager', 'staff'].includes(s.role))).toBe(true);
  });

  it('refuses the staff role with the owner named (AC13)', async () => {
    await expect(svc.add(staff, newUser)).rejects.toThrow(
      'Staff users have read-only access and cannot add staff users. Ask the account owner, Maria Okafor.',
    );
    expect(await svc.list(owner)).toHaveLength(3);
  });

  it('refuses the manager role with the owner named (AC14)', async () => {
    await expect(svc.add(manager, newUser)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(svc.add(manager, newUser)).rejects.toThrow(
      'Managers cannot add staff users. Ask the account owner, Maria Okafor.',
    );
  });

  it('refuses adding an owner and a bad email with 422', async () => {
    await expect(svc.add(owner, { ...newUser, role: 'owner' as never })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    await expect(svc.add(owner, { ...newUser, email: 'nope' })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    await expect(svc.add(owner, { ...newUser, name: ' ' })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('refuses a duplicate email with 409', async () => {
    await expect(svc.add(owner, { ...newUser, email: 'tomas@x.example' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('refuses an actor without a seller', async () => {
    await expect(svc.list({ userId: 'x', platformStaff: false })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
