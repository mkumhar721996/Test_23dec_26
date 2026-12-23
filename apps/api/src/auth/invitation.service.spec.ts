import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock, FakeIdentityProvider, FakeUnitOfWork } from '../../test/fakes';
import { InvitationService } from './invitation.service';

const email = 'tomas@example.com';
const DAY = 86_400_000;

describe('InvitationService', () => {
  let uow: FakeUnitOfWork;
  let idp: FakeIdentityProvider;
  let clock: FakeClock;
  let svc: InvitationService;

  async function invite(role: 'warehouse_staff' | 'admin'): Promise<string> {
    await svc.invite({ email, role, invitedBy: null });
    return uow.outboxRows.at(-1)!.payload.token as string;
  }

  beforeEach(() => {
    uow = new FakeUnitOfWork();
    idp = new FakeIdentityProvider();
    clock = new FakeClock();
    svc = new InvitationService(uow, idp, clock);
  });

  it.each(['warehouse_staff', 'admin'] as const)('creates a %s account from an invitation', async (role) => {
    const token = await invite(role);
    await svc.accept(token, 'Correct-horse9');
    expect((await uow.repos.accounts.findByEmail(email))!.roles).toEqual([role]);
    expect(uow.outboxRows[0]).toMatchObject({ toEmail: email, template: 'invitation' });
  });

  it('refuses a role that is not by invitation', async () => {
    await expect(svc.invite({ email, role: 'buyer' as never, invitedBy: null })).rejects.toMatchObject({
      status: 400,
    });
  });

  it('accepts on day 7', async () => {
    const token = await invite('admin');
    clock.advance(7 * DAY);
    expect(await svc.inspect(token)).toMatchObject({ state: 'valid' });
    await svc.accept(token, 'Correct-horse9');
    expect(await uow.repos.accounts.findByEmail(email)).toBeDefined();
  });

  it('refuses an invitation older than 7 days', async () => {
    const token = await invite('admin');
    clock.advance(7 * DAY + 1);
    expect(await svc.inspect(token)).toMatchObject({ state: 'expired' });
    await expect(svc.accept(token, 'Correct-horse9')).rejects.toMatchObject({
      status: 410,
      response: { code: 'INVITATION_EXPIRED' },
    });
    expect(await uow.repos.accounts.findByEmail(email)).toBeUndefined();
  });

  it('refuses a second use and leaves the first account untouched', async () => {
    const token = await invite('admin');
    await svc.accept(token, 'First-password-1');
    const sub = `auth0|${email}`;
    await expect(svc.accept(token, 'Second-password-2')).rejects.toMatchObject({
      status: 409,
      response: { code: 'INVITATION_USED' },
    });
    expect(idp.passwords.get(sub)).toBe('First-password-1');
    expect(idp.created).toHaveLength(1);
    expect(await svc.inspect(token)).toMatchObject({ state: 'used' });
  });

  it('rolls the claim back when the identity provider fails', async () => {
    const token = await invite('admin');
    idp.failCreate = true;
    await expect(svc.accept(token, 'Correct-horse9')).rejects.toThrow('auth0 down');
    idp.failCreate = false;
    await svc.accept(token, 'Correct-horse9');
    expect(await uow.repos.accounts.findByEmail(email)).toBeDefined();
  });
});
