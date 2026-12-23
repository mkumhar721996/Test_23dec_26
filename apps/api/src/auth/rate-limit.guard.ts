import { CanActivate, ExecutionContext, Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK } from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';
import { normalizeEmail } from './credentials';

export interface RateLimitOptions {
  perEmail: number;
  windowMs: number;
}

const DEFAULTS: RateLimitOptions = { perEmail: 5, windowMs: 15 * 60_000 };

/**
 * Fixed-window throttle for the public routes that send email, create accounts or check passwords.
 * Counts per email in the body, per route. There is deliberately no per-address counter: the only
 * caller is the Web App server, which forwards no client address, so `req.ip` would be the same
 * for every visitor. Accepted trade-off: anyone can spend a victim's 5 requests per window (a lockout
 * nuisance) and nothing slows guessing across many emails; restore a per-address counter once the
 * Web App forwards the real client address. In-memory: each API instance limits on its own.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly windows = new Map<string, { start: number; count: number }>();
  private readonly logger = new Logger(RateLimitGuard.name);
  /** Mutable only so specs can shrink the limits; production always uses DEFAULTS. */
  readonly options: RateLimitOptions = { ...DEFAULTS };

  constructor(@Inject(CLOCK) private readonly clock: Clock) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const route = String(req.route?.path ?? req.path ?? '');
    const now = this.clock.now();
    this.sweep(now);
    const email = req.body?.email;
    if (typeof email === 'string' && email) {
      const allowed = this.hit(`${route}:${normalizeEmail(email)}`, this.options.perEmail, now);
      if (!allowed) {
        this.logger.warn(`rate_limited route=${route}`);
        throw authError(429, 'RATE_LIMITED', 'Too many requests. Try again later.');
      }
    }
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
