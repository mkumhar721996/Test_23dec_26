import { Global, Logger, Module } from '@nestjs/common';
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
    let broken = false;
    try {
      await client.query('begin');
      const result = await fn(pgRepos(client));
      await client.query('commit');
      return result;
    } catch (e) {
      try {
        await client.query('rollback');
      } catch {
        broken = true;
      }
      throw e;
    } finally {
      client.release(broken || undefined);
    }
  }
}

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: () => {
        const pool = new Pool({ connectionString: process.env.DATABASE_URL });
        // An idle client dropping its connection emits 'error'; unhandled, it would crash the process.
        pool.on('error', (err) => Logger.error(`Idle database client error: ${err.message}`, 'Database'));
        return pool;
      },
    },
    { provide: UNIT_OF_WORK, useFactory: (pool: Pool) => new PgUnitOfWork(pool), inject: [PG_POOL] },
  ],
  exports: [PG_POOL, UNIT_OF_WORK],
})
export class DatabaseModule {}
