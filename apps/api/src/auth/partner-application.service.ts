import { Inject, Injectable } from '@nestjs/common';
import type { UnitOfWork } from '../db/database.module';
import { CLOCK, IDENTITY_PROVIDER, UNIT_OF_WORK } from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';
import { requireEmail, requirePassword } from './credentials';
import type { IdentityProvider } from './identity-provider';

@Injectable()
export class PartnerApplicationService {
  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(IDENTITY_PROVIDER) private readonly idp: IdentityProvider,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async apply(input: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<{ status: 'pending'; submittedAt: string }> {
    const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : '';
    if (!fullName) throw authError(400, 'FULL_NAME_REQUIRED', 'Enter your full name.');
    const email = requireEmail(input.email);
    const password = requirePassword(input.password);
    if (await this.uow.repos.accounts.findByEmail(email)) {
      throw authError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }
    const { sub } = await this.idp.createUser(email, password);
    const now = new Date(this.clock.now());
    const application = await this.uow.run(async (r) => {
      const account = await r.accounts.create({ email, auth0Sub: sub, roles: ['delivery_partner'] });
      return r.accounts.createApplication(account.id, fullName, now);
    });
    return { status: 'pending', submittedAt: application.submittedAt.toISOString() };
  }

  async approve(applicationId: string, adminAccountId: string): Promise<void> {
    const approved = await this.uow.repos.accounts.approveApplication(
      applicationId,
      adminAccountId,
      new Date(this.clock.now()),
    );
    if (!approved) throw authError(404, 'APPLICATION_NOT_FOUND', 'No pending application with this id.');
  }
}
