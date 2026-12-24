import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Actor } from '../auth/actor';
import { canAddStaff, type StaffRole } from './roles';
import { SELLER_REPOSITORY, type SellerRepository } from './seller.repository';

export type NewStaffUser = { name: string; email: string; role: Exclude<StaffRole, 'owner'> };

export type StaffUserView = { name: string; email: string; role: StaffRole; addedAt: string };

export const STAFF_CLOCK = Symbol('STAFF_CLOCK');

@Injectable()
export class StaffService {
  private readonly now: () => Date;

  constructor(
    @Inject(SELLER_REPOSITORY) private readonly repo: SellerRepository,
    @Optional() @Inject(STAFF_CLOCK) now?: () => Date,
  ) {
    this.now = now ?? (() => new Date());
  }

  async list(actor: Actor): Promise<StaffUserView[]> {
    const sellerId = this.requireSeller(actor);
    return (await this.repo.listStaff(sellerId)).map(toView);
  }

  async add(actor: Actor, input: NewStaffUser): Promise<StaffUserView> {
    const sellerId = this.requireSeller(actor);
    if (!actor.role || !canAddStaff(actor.role)) {
      const members = await this.repo.listStaff(sellerId);
      const ownerName = members.find((m) => m.role === 'owner')?.name ?? 'the account owner';
      throw new ForbiddenException(
        actor.role === 'manager'
          ? `Managers cannot add staff users. Ask the account owner, ${ownerName}.`
          : `Staff users have read-only access and cannot add staff users. Ask the account owner, ${ownerName}.`,
      );
    }

    const errors: Record<string, string> = {};
    if (!input.name?.trim()) errors.name = 'Enter a full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email ?? '')) {
      errors.email = 'Enter an email address like name@example.com.';
    }
    if (input.role !== 'manager' && input.role !== 'staff') {
      errors.role = 'Choose Manager or Staff.';
    }
    if (Object.keys(errors).length > 0) throw new UnprocessableEntityException({ errors });

    const email = input.email.trim().toLowerCase();
    const members = await this.repo.listStaff(sellerId);
    if (members.some((m) => m.email.toLowerCase() === email)) {
      throw new ConflictException('A staff user with this email already exists.');
    }
    const user = { sellerId, name: input.name.trim(), email, role: input.role, addedAt: this.now() };
    await this.repo.addStaff(user);
    return toView(user);
  }

  private requireSeller(actor: Actor): string {
    if (!actor.sellerId) throw new ForbiddenException('You do not belong to a seller account.');
    return actor.sellerId;
  }
}

function toView(user: { name: string; email: string; role: StaffRole; addedAt: Date }): StaffUserView {
  return { name: user.name, email: user.email, role: user.role, addedAt: user.addedAt.toISOString() };
}
