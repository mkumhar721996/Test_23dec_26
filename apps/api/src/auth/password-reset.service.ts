import { Inject, Injectable } from '@nestjs/common';
import type { UnitOfWork } from '../db/database.module';
import { CLOCK, IDENTITY_PROVIDER, RESET_TTL_MS, UNIT_OF_WORK } from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';
import { hashToken, newLinkToken, normalizeEmail, requirePassword } from './credentials';
import type { IdentityProvider } from './identity-provider';

export type LinkState = 'valid' | 'expired' | 'used';

@Injectable()
export class PasswordResetService {
  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(IDENTITY_PROVIDER) private readonly idp: IdentityProvider,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Never says whether the address is registered: the caller answers 202 either way. */
  async request(email: string): Promise<void> {
    const account = await this.uow.repos.accounts.findByEmail(normalizeEmail(String(email ?? '')));
    if (!account) return;
    const { token, hash } = newLinkToken();
    const expiresAt = new Date(this.clock.now() + RESET_TTL_MS);
    await this.uow.run(async (r) => {
      await r.tokens.createReset(hash, account.id, expiresAt);
      await r.outbox.enqueue({ toEmail: account.email, template: 'password-reset', payload: { token } });
    });
  }

  /** An unknown token reads as expired: the page shows the same error and the same way out. */
  async inspect(token: string): Promise<LinkState> {
    const record = await this.uow.repos.tokens.findReset(hashToken(token));
    if (!record) return 'expired';
    if (record.usedAt) return 'used';
    return this.clock.now() < record.expiresAt.getTime() ? 'valid' : 'expired';
  }

  async confirm(token: string, password: string): Promise<void> {
    requirePassword(password);
    const now = new Date(this.clock.now());
    await this.uow.run(async (r) => {
      const accountId = await r.tokens.claimReset(hashToken(token), now);
      if (!accountId) throw authError(410, 'RESET_LINK_INVALID', 'This reset link has expired or was already used.');
      const account = (await r.accounts.findById(accountId))!;
      // Inside the transaction: if Auth0 fails the claim rolls back and the link stays usable.
      await this.idp.setPassword(account.auth0Sub, password);
    });
  }
}
