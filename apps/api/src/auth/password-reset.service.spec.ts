import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock, FakeIdentityProvider, FakeUnitOfWork } from '../../test/fakes';
import { PasswordResetService } from './password-reset.service';

const email = 'amara@example.com';
const HOUR = 3_600_000;

describe('PasswordResetService', () => {
  let uow: FakeUnitOfWork;
  let idp: FakeIdentityProvider;
  let clock: FakeClock;
  let svc: PasswordResetService;
  let sub: string;

  async function issue(): Promise<string> {
    await svc.request(email);
    return uow.outboxRows.at(-1)!.payload.token as string;
  }

  beforeEach(async () => {
    uow = new FakeUnitOfWork();
    idp = new FakeIdentityProvider();
    clock = new FakeClock();
    svc = new PasswordResetService(uow, idp, clock);
    sub = idp.seed(email, 'Old-password-1');
    await uow.repos.accounts.create({ email, auth0Sub: sub, roles: ['buyer'] });
  });

  it('queues a reset email with a link for a known address', async () => {
    await svc.request(email);
    expect(uow.outboxRows).toHaveLength(1);
    expect(uow.outboxRows[0]).toMatchObject({ toEmail: email, template: 'password-reset' });
  });

  it('answers the same for an unknown address and queues nothing', async () => {
    await expect(svc.request('ghost@example.com')).resolves.toBeUndefined();
    expect(uow.outboxRows).toHaveLength(0);
  });

  it('sets the new password through a link that is 23h59m old', async () => {
    const token = await issue();
    clock.advance(24 * HOUR - 60_000);
    await svc.confirm(token, 'New-password-1');
    expect(idp.passwords.get(sub)).toBe('New-password-1');
  });

  it.each(['expired', 'used'])('shows %s for a dead link', async (kind) => {
    const token = await issue();
    if (kind === 'expired') clock.advance(24 * HOUR);
    else await svc.confirm(token, 'New-password-1');
    expect(await svc.inspect(token)).toBe(kind);
    await expect(svc.confirm(token, 'Other-password-2')).rejects.toMatchObject({ status: 410 });
  });

  it('leaves the link usable when the identity provider fails', async () => {
    const token = await issue();
    idp.setPassword = async () => {
      throw new Error('auth0 down');
    };
    await expect(svc.confirm(token, 'New-password-1')).rejects.toThrow('auth0 down');
    expect(await svc.inspect(token)).toBe('valid');
  });

  it('does not clear a lockout', async () => {
    const token = await issue();
    const acc = (await uow.repos.accounts.findByEmail(email))!;
    for (let i = 0; i < 5; i++) await uow.repos.accounts.recordFailure(acc.id, new Date(clock.now()));
    await svc.confirm(token, 'New-password-1');
    expect((await uow.repos.accounts.findByEmail(email))!.lockedUntil).not.toBeNull();
  });
});
