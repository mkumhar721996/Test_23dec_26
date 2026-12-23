import { Inject, Injectable } from '@nestjs/common';
import type { UnitOfWork } from '../db/database.module';
import { CLOCK, INACTIVITY_MS, UNIT_OF_WORK } from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';

@Injectable()
export class SessionService {
  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async open(accountId: string, jti: string): Promise<void> {
    await this.uow.repos.sessions.create(jti, accountId, new Date(this.clock.now()));
  }

  /** Fails when revoked or idle for 30 minutes; otherwise restarts the idle window. */
  async validate(jti: string): Promise<{ accountId: string; lastActivityAt: Date }> {
    const now = this.clock.now();
    const session = await this.uow.repos.sessions.touchIfActive(
      jti,
      new Date(now),
      new Date(now - INACTIVITY_MS),
    );
    if (!session) throw authError(401, 'SESSION_EXPIRED', 'Your session has ended. Sign in again.');
    return session;
  }

  async revoke(jti: string): Promise<void> {
    await this.uow.repos.sessions.revoke(jti, new Date(this.clock.now()));
  }
}
