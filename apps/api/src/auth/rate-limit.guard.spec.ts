import { describe, expect, it } from 'vitest';
import { FakeClock } from '../../test/fakes';
import { RateLimitGuard } from './rate-limit.guard';

const ctx = (ip: string, body: unknown = {}, path = '/auth/sign-in') =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ ip, body, route: { path } }) }),
  }) as any;

describe('RateLimitGuard', () => {
  it('refuses with 429 once an address exceeds its limit in the window', () => {
    const guard = new RateLimitGuard(new FakeClock(), { perIp: 3, perEmail: 100, windowMs: 60_000 });
    for (let i = 0; i < 3; i++) expect(guard.canActivate(ctx('1.1.1.1'))).toBe(true);
    expect(() => guard.canActivate(ctx('1.1.1.1'))).toThrowError(/Too many/);
    try {
      guard.canActivate(ctx('1.1.1.1'));
    } catch (e: any) {
      expect(e.getStatus()).toBe(429);
      expect(e.getResponse().code).toBe('RATE_LIMITED');
    }
    expect(guard.canActivate(ctx('2.2.2.2'))).toBe(true);
  });

  it('limits per email across addresses, ignoring case', () => {
    const guard = new RateLimitGuard(new FakeClock(), { perIp: 100, perEmail: 2, windowMs: 60_000 });
    const path = '/auth/password-reset/request';
    expect(guard.canActivate(ctx('1.1.1.1', { email: 'A@x.com' }, path))).toBe(true);
    expect(guard.canActivate(ctx('2.2.2.2', { email: 'a@x.com' }, path))).toBe(true);
    expect(() => guard.canActivate(ctx('3.3.3.3', { email: 'a@X.com' }, path))).toThrowError(/Too many/);
  });

  it('allows again after the window passes', () => {
    const clock = new FakeClock();
    const guard = new RateLimitGuard(clock, { perIp: 1, perEmail: 1, windowMs: 60_000 });
    guard.canActivate(ctx('1.1.1.1'));
    expect(() => guard.canActivate(ctx('1.1.1.1'))).toThrow();
    clock.advance(60_000);
    expect(guard.canActivate(ctx('1.1.1.1'))).toBe(true);
  });
});
