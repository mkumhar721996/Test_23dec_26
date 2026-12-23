import { Inject, Injectable, Logger } from '@nestjs/common';
import type { UnitOfWork } from '../db/database.module';
import {
  areaForRoles,
  CLOCK,
  IDENTITY_PROVIDER,
  LOCKOUT_THRESHOLD,
  UNIT_OF_WORK,
} from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';
import { normalizeEmail } from './credentials';
import type { IdentityProvider } from './identity-provider';

export interface SignedIn {
  accessToken: string;
  expiresIn: number;
  accountId: string;
  email: string;
  roles: string[];
  area: string;
}

@Injectable()
export class SignInService {
  private readonly logger = new Logger(SignInService.name);

  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(IDENTITY_PROVIDER) private readonly idp: IdentityProvider,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async signIn(input: { email: string; password: string }): Promise<SignedIn> {
    const email = normalizeEmail(String(input.email ?? ''));
    const { accounts, sessions } = this.uow.repos;
    const account = await accounts.findByEmail(email);
    if (!account) throw this.invalid();

    const now = new Date(this.clock.now());
    // The attempt is reserved atomically before the password is checked, so a burst of parallel
    // guesses cannot all slip past the lock. While locked the password is not checked, so a
    // correct one is refused too.
    const claim = await accounts.claimAttempt(account.id, now);
    if (!claim.granted) {
      this.logger.warn(`sign_in_refused code=ACCOUNT_LOCKED accountId=${account.id}`);
      throw this.locked(claim.lockedUntil ?? now);
    }

    const auth = await this.idp.verifyPassword(email, String(input.password ?? ''));
    if (!auth) {
      if (claim.lockedUntil && claim.lockedUntil > now) {
        this.logger.warn(`account_locked accountId=${account.id} failedAttempts=${claim.failedAttempts}`);
        throw this.locked(claim.lockedUntil);
      }
      throw this.invalid(Math.max(0, LOCKOUT_THRESHOLD - claim.failedAttempts));
    }

    await accounts.resetFailures(account.id);
    if (account.roles.includes('delivery_partner')) {
      const application = await accounts.findApplicationByAccount(account.id);
      if (application?.status !== 'approved') {
        this.logger.warn(`sign_in_refused code=PARTNER_PENDING accountId=${account.id}`);
        throw authError(403, 'PARTNER_PENDING', 'Your partner application is awaiting approval.');
      }
    }

    await sessions.create(auth.jti, account.id, now);
    return {
      accessToken: auth.accessToken,
      expiresIn: auth.expiresIn,
      accountId: account.id,
      email: account.email,
      roles: account.roles,
      area: areaForRoles(account.roles),
    };
  }

  private invalid(attemptsLeft?: number) {
    return authError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.', { attemptsLeft });
  }

  private locked(until: Date) {
    return authError(423, 'ACCOUNT_LOCKED', 'This account is locked.', { lockedUntil: until.toISOString() });
  }
}
