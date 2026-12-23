import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock, FakeIdentityProvider, FakeUnitOfWork } from '../../test/fakes';
import { SignInService } from './sign-in.service';

const email = 'amara@example.com';
const password = 'Correct-horse9';
const creds = { email, password };
const wrong = { email, password: 'nope' };

describe('SignInService', () => {
  let uow: FakeUnitOfWork;
  let idp: FakeIdentityProvider;
  let clock: FakeClock;
  let svc: SignInService;

  async function seed(role: string, partnerStatus?: 'pending' | 'approved', mail = email) {
    const sub = idp.seed(mail, password);
    const acc = await uow.repos.accounts.create({ email: mail, auth0Sub: sub, roles: [role] });
    if (partnerStatus) {
      const app = await uow.repos.accounts.createApplication(acc.id, 'Lena', new Date(clock.now()));
      if (partnerStatus === 'approved') await uow.repos.accounts.approveApplication(app.id, acc.id, new Date());
    }
    return acc;
  }
  const lock = async () => {
    for (let i = 0; i < 5; i++) await svc.signIn(wrong).catch(() => {});
  };

  beforeEach(() => {
    uow = new FakeUnitOfWork();
    idp = new FakeIdentityProvider();
    clock = new FakeClock();
    svc = new SignInService(uow, idp, clock);
  });

  it.each([
    ['buyer', '/area/buyer'],
    ['seller', '/area/seller'],
    ['warehouse_staff', '/area/warehouse'],
    ['admin', '/area/admin'],
    ['delivery_partner', '/area/partner'],
  ])('signs in a %s', async (role, area) => {
    await seed(role, role === 'delivery_partner' ? 'approved' : undefined);
    const r = await svc.signIn(creds);
    expect(r.area).toBe(area);
    expect(uow.data.sessions).toHaveLength(1);
  });

  it('refuses a wrong password with the attempts left', async () => {
    await seed('buyer');
    await expect(svc.signIn(wrong)).rejects.toMatchObject({
      status: 401,
      response: { code: 'INVALID_CREDENTIALS', attemptsLeft: 4 },
    });
  });

  it('refuses an unknown email without counting anything', async () => {
    await expect(svc.signIn(wrong)).rejects.toMatchObject({ status: 401 });
    expect(idp.verifyCalls).toBe(0);
  });

  it('refuses a delivery partner awaiting approval', async () => {
    await seed('delivery_partner', 'pending');
    await expect(svc.signIn(creds)).rejects.toMatchObject({ response: { code: 'PARTNER_PENDING' } });
    expect(uow.data.sessions).toHaveLength(0);
  });

  it('locks on the 5th consecutive failure', async () => {
    await seed('buyer');
    await lock();
    expect((await uow.repos.accounts.findByEmail(email))!.lockedUntil).toEqual(
      new Date(clock.now() + 15 * 60_000),
    );
  });

  it('does not lock after 4 failures', async () => {
    await seed('buyer');
    for (let i = 0; i < 4; i++) await svc.signIn(wrong).catch(() => {});
    expect((await svc.signIn(creds)).area).toBe('/area/buyer');
    expect((await uow.repos.accounts.findByEmail(email))!.failedAttempts).toBe(0);
  });

  it('refuses the correct password for 15 minutes', async () => {
    await seed('buyer');
    await lock();
    clock.advance(15 * 60_000 - 1);
    await expect(svc.signIn(creds)).rejects.toMatchObject({ status: 423, response: { code: 'ACCOUNT_LOCKED' } });
    expect(idp.verifyCalls).toBe(5);
  });

  it('lets only 5 parallel guesses reach the identity provider', async () => {
    await seed('buyer');
    const results = await Promise.allSettled(Array.from({ length: 20 }, () => svc.signIn(wrong)));
    expect(idp.verifyCalls).toBe(5);
    expect(results.filter((r) => r.status === 'rejected' && r.reason.status === 423).length).toBeGreaterThanOrEqual(15);
  });

  it('accepts the correct password once the lockout has ended', async () => {
    await seed('buyer');
    await lock();
    clock.advance(15 * 60_000);
    expect((await svc.signIn(creds)).area).toBe('/area/buyer');
  });
});
