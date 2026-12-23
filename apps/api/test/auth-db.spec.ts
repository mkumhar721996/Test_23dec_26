import { join } from 'node:path';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PgUnitOfWork } from '../src/db/database.module';
import { migrate } from '../src/db/migrate';
import { hashToken } from '../src/auth/credentials';
import { InvitationService } from '../src/auth/invitation.service';
import { PasswordResetService } from '../src/auth/password-reset.service';
import { FakeClock, FakeIdentityProvider } from './fakes';

// Runs against a real PostgreSQL; the in-memory fakes cannot show races.
// On request: TEST_DATABASE_URL=postgres://... pnpm exec vitest run test/auth-db.spec.ts
const url = process.env.TEST_DATABASE_URL;

describe.runIf(url)('Auth repositories on PostgreSQL', () => {
  let pool: Pool;
  let uow: PgUnitOfWork;
  const clock = new FakeClock(Date.now());
  const idp = new FakeIdentityProvider();

  beforeAll(async () => {
    if (!/test/i.test(new URL(url!).pathname)) throw new Error('TEST_DATABASE_URL must name a database containing "test".');
    pool = new Pool({ connectionString: url });
    await pool.query('drop schema public cascade; create schema public');
    await migrate(pool, join(__dirname, '..', 'migrations'));
    uow = new PgUnitOfWork(pool);
  });
  afterAll(() => pool?.end());

  it('grants only 5 of 12 concurrent attempts and then locks', async () => {
    const { id } = await uow.repos.accounts.create({ email: 'race@example.com', auth0Sub: 'auth0|race', roles: ['buyer'] });
    const now = new Date();
    const claims = await Promise.all(Array.from({ length: 12 }, () => uow.repos.accounts.claimAttempt(id, now)));
    expect(claims.filter((c) => c.granted)).toHaveLength(5);
    const account = (await uow.repos.accounts.findById(id))!;
    expect(account.failedAttempts).toBe(5);
    expect(account.lockedUntil).not.toBeNull();
  });

  it('lets only one of two concurrent accepts of an invitation win', async () => {
    const svc = new InvitationService(uow, idp, clock);
    await svc.invite({ email: 'invitee@example.com', role: 'admin', invitedBy: null });
    const { rows } = await pool.query("select payload from email_outbox where to_email = 'invitee@example.com'");
    const token = rows[0].payload.token as string;
    const results = await Promise.allSettled([svc.accept(token, 'A-password-1'), svc.accept(token, 'B-password-2')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const { rows: accounts } = await pool.query("select 1 from accounts where email = 'invitee@example.com'");
    expect(accounts).toHaveLength(1);
  });

  it('consumes a reset token once under concurrency', async () => {
    const svc = new PasswordResetService(uow, idp, clock);
    const sub = idp.seed('reset@example.com', 'Old-password-1');
    await uow.repos.accounts.create({ email: 'reset@example.com', auth0Sub: sub, roles: ['buyer'] });
    await svc.request('reset@example.com');
    const { rows } = await pool.query("select payload from email_outbox where to_email = 'reset@example.com'");
    const token = rows[0].payload.token as string;
    const results = await Promise.allSettled([svc.confirm(token, 'A-password-1'), svc.confirm(token, 'B-password-2')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await svc.inspect(token)).toBe('used');
    const stored = await pool.query('select token_hash from password_reset_tokens');
    expect(stored.rows.map((r) => r.token_hash)).toContain(hashToken(token));
    expect(stored.rows.map((r) => r.token_hash)).not.toContain(token);
  });
});
