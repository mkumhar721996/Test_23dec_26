import { Global, Module } from '@nestjs/common';
import { Pool } from 'pg';
import { PgAccountsRepository, type AccountsRepository } from '../auth/accounts.repository';
import { UNIT_OF_WORK } from '../auth/auth.constants';
import { PgOutboxRepository, type OutboxRepository } from '../auth/outbox.repository';
import { PgSessionsRepository, type SessionsRepository } from '../auth/sessions.repository';
import { PgTokensRepository, type TokensRepository } from '../auth/tokens.repository';

export const PG_POOL = Symbol('PG_POOL');

/** What pg's Pool and a checked-out client both offer. */
export interface Queryable {
  query(sql: string, params?: unknown[]): Promise<{ rows: any[]; rowCount: number | null }>;
}

export interface Repos {
  accounts: AccountsRepository;
  tokens: TokensRepository;
  sessions: SessionsRepository;
  outbox: OutboxRepository;
}

/** `run` executes `fn` in one database transaction: it commits, or rolls back when `fn` throws. */
export interface UnitOfWork {
  readonly repos: Repos;
  run<T>(fn: (repos: Repos) => Promise<T>): Promise<T>;
}

export function pgRepos(db: Queryable): Repos {
  return {
    accounts: new PgAccountsRepository(db),
    tokens: new PgTokensRepository(db),
    sessions: new PgSessionsRepository(db),
    outbox: new PgOutboxRepository(db),
  };
}

export class PgUnitOfWork implements UnitOfWork {
  readonly repos: Repos;

  constructor(private readonly pool: Pool) {
    this.repos = pgRepos(pool);
  }

  async run<T>(fn: (repos: Repos) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const result = await fn(pgRepos(client));
      await client.query('commit');
      return result;
    } catch (e) {
      await client.query('rollback');
      throw e;
    } finally {
      client.release();
    }
  }
}

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: () => new Pool({ connectionString: process.env.DATABASE_URL }),
    },
    { provide: UNIT_OF_WORK, useFactory: (pool: Pool) => new PgUnitOfWork(pool), inject: [PG_POOL] },
  ],
  exports: [PG_POOL, UNIT_OF_WORK],
})
export class DatabaseModule {}
