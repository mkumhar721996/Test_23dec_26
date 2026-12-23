import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { UnitOfWork } from '../db/database.module';
import { TOKEN_VERIFIER, UNIT_OF_WORK } from './auth.constants';
import { authError } from './auth.errors';
import { SessionService } from './session.service';
import type { TokenVerifier } from './token-verifier';

export interface AuthContext {
  accountId: string;
  jti: string;
  email: string;
  roles: string[];
  lastActivityAt: Date;
}

/** Verifies the Auth0 bearer token, then asks the server-side session whether it is still active. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(TOKEN_VERIFIER) private readonly verifier: TokenVerifier,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const header: string = req.headers?.authorization ?? '';
    if (!header.startsWith('Bearer ')) throw authError(401, 'SESSION_EXPIRED', 'Sign in to continue.');
    const { jti } = await this.verifier.verify(header.slice('Bearer '.length));
    const { accountId, lastActivityAt } = await this.sessions.validate(jti);
    const account = await this.uow.repos.accounts.findById(accountId);
    if (!account) throw authError(401, 'SESSION_EXPIRED', 'Sign in to continue.');
    const auth: AuthContext = { accountId, jti, email: account.email, roles: account.roles, lastActivityAt };
    req.auth = auth;
    return true;
  }
}
