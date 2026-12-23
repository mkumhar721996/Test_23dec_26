import type { Queryable } from '../db/database.module';

export interface SessionsRepository {
  create(jti: string, accountId: string, now: Date): Promise<void>;
  /**
   * Bumps last activity when the session is not revoked and was active after
   * `activeAfter`; one statement, so a dead session can never be revived.
   */
  touchIfActive(
    jti: string,
    now: Date,
    activeAfter: Date,
  ): Promise<{ accountId: string; lastActivityAt: Date } | undefined>;
  revoke(jti: string, now: Date): Promise<void>;
}

export class PgSessionsRepository implements SessionsRepository {
  constructor(private readonly db: Queryable) {}

  async create(jti: string, accountId: string, now: Date): Promise<void> {
    await this.db.query(
      'insert into sessions (id, account_id, last_activity_at) values ($1, $2, $3)',
      [jti, accountId, now],
    );
  }

  async touchIfActive(jti: string, now: Date, activeAfter: Date) {
    const { rows } = await this.db.query(
      `update sessions set last_activity_at = $2
       where id = $1 and revoked_at is null and last_activity_at > $3
       returning account_id`,
      [jti, now, activeAfter],
    );
    return rows[0] ? { accountId: rows[0].account_id as string, lastActivityAt: now } : undefined;
  }

  async revoke(jti: string, now: Date): Promise<void> {
    await this.db.query('update sessions set revoked_at = $2 where id = $1 and revoked_at is null', [
      jti,
      now,
    ]);
  }
}
