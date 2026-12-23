import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock, FakeIdentityProvider, FakeUnitOfWork } from '../../test/fakes';
import { PartnerApplicationService } from './partner-application.service';

describe('PartnerApplicationService', () => {
  let uow: FakeUnitOfWork;
  let idp: FakeIdentityProvider;
  let svc: PartnerApplicationService;
  const form = { fullName: 'Lena Fischer', email: 'lena@example.com', password: 'Correct-horse9' };

  beforeEach(() => {
    uow = new FakeUnitOfWork();
    idp = new FakeIdentityProvider();
    svc = new PartnerApplicationService(uow, idp, new FakeClock());
  });

  it('records a pending application', async () => {
    expect(await svc.apply(form)).toMatchObject({ status: 'pending' });
    const acc = (await uow.repos.accounts.findByEmail(form.email))!;
    expect(acc.roles).toEqual(['delivery_partner']);
    expect((await uow.repos.accounts.findApplicationByAccount(acc.id))!.status).toBe('pending');
  });

  it('approves an application', async () => {
    await svc.apply(form);
    const acc = (await uow.repos.accounts.findByEmail(form.email))!;
    const app = (await uow.repos.accounts.findApplicationByAccount(acc.id))!;
    await svc.approve(app.id, 'admin-1');
    expect((await uow.repos.accounts.findApplicationByAccount(acc.id))!.status).toBe('approved');
  });

  it('answers 404 for an unknown application', async () => {
    await expect(svc.approve('missing', 'admin-1')).rejects.toMatchObject({ status: 404 });
  });

  it('answers 404 for an already decided application', async () => {
    await svc.apply(form);
    const acc = (await uow.repos.accounts.findByEmail(form.email))!;
    const app = (await uow.repos.accounts.findApplicationByAccount(acc.id))!;
    await svc.approve(app.id, 'admin-1');
    await expect(svc.approve(app.id, 'admin-1')).rejects.toMatchObject({ status: 404 });
  });
});
