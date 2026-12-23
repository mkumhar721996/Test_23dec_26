import { describe, expect, it } from 'vitest';
import { FakeClock } from '../../test/fakes';
import { RateLimitGuard } from './rate-limit.guard';

const ctx = (body: unknown = {}, path = '/auth/sign-in') =>
  ({
    // Every request arrives from the Web App server, so the address is the same for all visitors.
    switchToHttp: () => ({ getRequest: () => ({ ip: '10.0.0.1', body, route: { path } }) }),
  }) as any;

const guardWith = (clock: FakeClock, limits: { perEmail: number; windowMs: number }) => {
  const guard = new RateLimitGuard(clock);
  Object.assign(guard.options, limits);
  return guard;
};

describe('RateLimitGuard', () => {
  it('refuses with 429 once an email exceeds its limit in the window', () => {
    const guard = guardWith(new FakeClock(), { perEmail: 3, windowMs: 60_000 });
    for (let i = 0; i < 3; i++) expect(guard.canActivate(ctx({ email: 'a@x.com' }))).toBe(true);
    try {
      guard.canActivate(ctx({ email: 'a@x.com' }));
      expect.unreachable();
    } catch (e: any) {
      expect(e.getStatus()).toBe(429);
      expect(e.getResponse().code).toBe('RATE_LIMITED');
    }
  });

  it('does not throttle different emails together, even from the same address', () => {
    const guard = guardWith(new FakeClock(), { perEmail: 1, windowMs: 60_000 });
    for (let i = 0; i < 50; i++) expect(guard.canActivate(ctx({ email: `user${i}@x.com` }))).toBe(true);
  });

  it('ignores case and counts per route', () => {
    const guard = guardWith(new FakeClock(), { perEmail: 2, windowMs: 60_000 });
    const path = '/auth/password-reset/request';
    expect(guard.canActivate(ctx({ email: 'A@x.com' }, path))).toBe(true);
    expect(guard.canActivate(ctx({ email: 'a@x.com' }, path))).toBe(true);
    expect(() => guard.canActivate(ctx({ email: 'a@X.com' }, path))).toThrowError(/Too many/);
    expect(guard.canActivate(ctx({ email: 'a@x.com' }, '/auth/sign-in'))).toBe(true);
  });

  it('allows again after the window passes', () => {
    const clock = new FakeClock();
    const guard = guardWith(clock, { perEmail: 1, windowMs: 60_000 });
    guard.canActivate(ctx({ email: 'a@x.com' }));
    expect(() => guard.canActivate(ctx({ email: 'a@x.com' }))).toThrow();
    clock.advance(60_000);
    expect(guard.canActivate(ctx({ email: 'a@x.com' }))).toBe(true);
  });
});
