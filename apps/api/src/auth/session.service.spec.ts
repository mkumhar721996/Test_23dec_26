import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock, FakeUnitOfWork } from '../../test/fakes';
import { SessionService } from './session.service';

describe('SessionService', () => {
  let clock: FakeClock;
  let svc: SessionService;
  const acc = 'account-1';

  beforeEach(() => {
    clock = new FakeClock();
    svc = new SessionService(new FakeUnitOfWork(), clock);
  });

  it('keeps a session active at 29 minutes idle', async () => {
    await svc.open(acc, 'jti1');
    clock.advance(29 * 60_000);
    await expect(svc.validate('jti1')).resolves.toMatchObject({ accountId: acc });
  });

  it('ends a session after 30 minutes idle', async () => {
    await svc.open(acc, 'jti1');
    clock.advance(30 * 60_000);
    await expect(svc.validate('jti1')).rejects.toMatchObject({ status: 401 });
  });

  it('a request at 29 minutes restarts the 30-minute window', async () => {
    await svc.open(acc, 'jti1');
    clock.advance(29 * 60_000);
    await svc.validate('jti1');
    clock.advance(29 * 60_000);
    await expect(svc.validate('jti1')).resolves.toBeDefined();
  });

  it('refuses a revoked or unknown session', async () => {
    await svc.open(acc, 'jti1');
    await svc.revoke('jti1');
    await expect(svc.validate('jti1')).rejects.toMatchObject({ status: 401 });
    await expect(svc.validate('nope')).rejects.toMatchObject({ status: 401 });
  });
});
