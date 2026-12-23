import { Pool } from 'pg';
import { PgUnitOfWork } from '../db/database.module';
import { SystemClock } from './clock';
import { InvitationService } from './invitation.service';
import { normalizeEmail } from './credentials';
import type { IdentityProvider } from './identity-provider';

/** Creates the first admin invitation; idempotent when an admin or an open invitation exists. */
async function main() {
  const email = normalizeEmail(process.env.ADMIN_BOOTSTRAP_EMAIL ?? '');
  if (!email) throw new Error('ADMIN_BOOTSTRAP_EMAIL is not set');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const uow = new PgUnitOfWork(pool);
    const clock = new SystemClock();
    if ((await uow.repos.accounts.hasAdmin(email)) || (await uow.repos.tokens.hasOpenInvitation(email, new Date(clock.now())))) {
      console.log(`nothing to do for ${email}`);
      return;
    }
    // Inviting never touches the identity provider, so none is needed here.
    const svc = new InvitationService(uow, undefined as unknown as IdentityProvider, clock);
    await svc.invite({ email, role: 'admin', invitedBy: null });
    console.log(`invitation queued for ${email}; the worker sends it`);
  } finally {
    await pool.end();
  }
}

void main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
