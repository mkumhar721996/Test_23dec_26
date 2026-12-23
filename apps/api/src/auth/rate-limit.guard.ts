import { CanActivate, ExecutionContext, Inject, Injectable, Optional } from '@nestjs/common';
import { CLOCK } from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';
import { normalizeEmail } from './credentials';

export interface RateLimitOptions {
  perIp: number;
  perEmail: number;
  windowMs: number;
}

export const RATE_LIMIT_OPTIONS = Symbol('RATE_LIMIT_OPTIONS');
const DEFAULTS: RateLimitOptions = { perIp: 20, perEmail: 5, windowMs: 15 * 60_000 };

/**
 * Fixed-window throttle for the public routes that send email, create accounts or check passwords.
 * Counts per client address and per email in the body, per route. In-memory: each API instance
 * limits on its own.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly windows = new Map<string, { start: number; count: number }>();
  private readonly options: RateLimitOptions;

  constructor(
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional() @Inject(RATE_LIMIT_OPTIONS) options?: Partial<RateLimitOptions>,
  ) {
    this.options = { ...DEFAULTS, ...options };
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const route = String(req.route?.path ?? req.path ?? '');
    const now = this.clock.now();
    this.sweep(now);
    const email = req.body?.email;
    const ok = [
      this.hit(`ip:${route}:${req.ip}`, this.options.perIp, now),
      typeof email === 'string' && email
        ? this.hit(`email:${route}:${normalizeEmail(email)}`, this.options.perEmail, now)
        : true,
    ];
    if (ok.includes(false)) throw authError(429, 'RATE_LIMITED', 'Too many requests. Try again later.');
    return true;
  }

  private hit(key: string, limit: number, now: number): boolean {
    const w = this.windows.get(key);
    if (!w || now - w.start >= this.options.windowMs) {
      this.windows.set(key, { start: now, count: 1 });
      return true;
    }
    w.count += 1;
    return w.count <= limit;
  }

  private sweep(now: number): void {
    if (this.windows.size < 10_000) return;
    for (const [key, w] of this.windows) if (now - w.start >= this.options.windowMs) this.windows.delete(key);
  }
}
