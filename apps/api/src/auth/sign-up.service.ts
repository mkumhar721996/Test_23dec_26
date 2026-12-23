import { Inject, Injectable } from '@nestjs/common';
import type { UnitOfWork } from '../db/database.module';
import { areaForRoles, CLOCK, IDENTITY_PROVIDER, UNIT_OF_WORK } from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';
import { requireEmail, requirePassword } from './credentials';
import type { IdentityProvider } from './identity-provider';
import type { SignedIn } from './sign-in.service';

const SELF_SIGN_UP_TYPES = ['buyer', 'seller'];

@Injectable()
export class SignUpService {
  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(IDENTITY_PROVIDER) private readonly idp: IdentityProvider,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async signUp(input: { email: string; password: string; accountType: 'buyer' | 'seller' }): Promise<SignedIn> {
    if (!SELF_SIGN_UP_TYPES.includes(input.accountType)) {
      throw authError(400, 'ACCOUNT_TYPE_NOT_ALLOWED', 'Choose buyer or seller.');
    }
    const email = requireEmail(input.email);
    const password = requirePassword(input.password);
    if (await this.uow.repos.accounts.findByEmail(email)) {
      throw authError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }
    const { sub } = await this.idp.createUser(email, password);
    const account = await this.uow.run((r) =>
      r.accounts.create({ email, auth0Sub: sub, roles: [input.accountType] }),
    );
    const auth = await this.idp.verifyPassword(email, password);
    if (!auth) throw authError(502, 'IDENTITY_PROVIDER_ERROR', 'Account created; sign in to continue.');
    await this.uow.repos.sessions.create(auth.jti, account.id, new Date(this.clock.now()));
    return {
      accessToken: auth.accessToken,
      expiresIn: auth.expiresIn,
      accountId: account.id,
      email,
      roles: account.roles,
      area: areaForRoles(account.roles),
    };
  }
}
