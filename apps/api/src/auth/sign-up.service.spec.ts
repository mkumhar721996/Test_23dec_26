import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock, FakeIdentityProvider, FakeUnitOfWork } from '../../test/fakes';
import { SignUpService } from './sign-up.service';

describe('SignUpService', () => {
  let uow: FakeUnitOfWork;
  let idp: FakeIdentityProvider;
  let svc: SignUpService;

  beforeEach(() => {
    uow = new FakeUnitOfWork();
    idp = new FakeIdentityProvider();
    svc = new SignUpService(uow, idp, new FakeClock());
  });

  it('creates a buyer or seller account', async () => {
    const r = await svc.signUp({ email: 'amara@example.com', password: 'Correct-horse9', accountType: 'seller' });
    expect(r.roles).toEqual(['seller']);
    expect(await uow.repos.accounts.findByEmail('amara@example.com')).toMatchObject({
      email: 'amara@example.com',
      roles: ['seller'],
    });
    expect(idp.created).toEqual(['amara@example.com']);
    expect(r.accessToken).toBeTruthy();
  });

  it.each(['admin', 'warehouse_staff', 'delivery_partner'])('refuses the %s account type', async (type) => {
    await expect(
      svc.signUp({ email: 'x@example.com', password: 'Correct-horse9', accountType: type as never }),
    ).rejects.toMatchObject({ response: { code: 'ACCOUNT_TYPE_NOT_ALLOWED' } });
    expect(idp.created).toHaveLength(0);
  });

  it('refuses a duplicate email', async () => {
    const form = { email: 'amara@example.com', password: 'Correct-horse9', accountType: 'buyer' as const };
    await svc.signUp(form);
    await expect(svc.signUp(form)).rejects.toMatchObject({ status: 409, response: { code: 'EMAIL_TAKEN' } });
  });

  it('refuses a short password', async () => {
    await expect(
      svc.signUp({ email: 'a@example.com', password: 'short', accountType: 'buyer' }),
    ).rejects.toMatchObject({ status: 400, response: { code: 'WEAK_PASSWORD' } });
  });
});
