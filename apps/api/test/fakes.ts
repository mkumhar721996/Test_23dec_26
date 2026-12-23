import { createHash, randomUUID } from 'node:crypto';
import type { Repos, UnitOfWork } from '../src/db/database.module';
import type { Account, AccountsRepository, PartnerApplication } from '../src/auth/accounts.repository';
import { LOCKOUT_MS, LOCKOUT_THRESHOLD } from '../src/auth/auth.constants';
import { authError } from '../src/auth/auth.errors';
import type { Clock } from '../src/auth/clock';
import type { IdentityProvider } from '../src/auth/identity-provider';
import type { OutboxMessage, OutboxRepository } from '../src/auth/outbox.repository';
import type { SessionsRepository } from '../src/auth/sessions.repository';
import type { InvitationRecord, ResetRecord, TokensRepository } from '../src/auth/tokens.repository';

export class FakeClock implements Clock {
  constructor(private ms = Date.UTC(2026, 11, 23, 10, 0, 0)) {}
  now(): number {
    return this.ms;
  }
  advance(ms: number): void {
    this.ms += ms;
  }
}

export const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

interface Data {
  accounts: Account[];
  applications: PartnerApplication[];
  resets: Map<string, ResetRecord>;
  invitations: Map<string, InvitationRecord>;
  sessions: { jti: string; accountId: string; lastActivityAt: Date; revokedAt: Date | null }[];
  outbox: OutboxMessage[];
}

/** In-memory ports; `run` restores a snapshot when the callback throws, like a rollback. */
export class FakeUnitOfWork implements UnitOfWork {
  data: Data = {
    accounts: [],
    applications: [],
    resets: new Map(),
    invitations: new Map(),
    sessions: [],
    outbox: [],
  };
  readonly repos: Repos;

  constructor() {
    const d = () => this.data;
    const accounts: AccountsRepository = {
      findByEmail: async (email) => d().accounts.find((a) => a.email === email),
      findById: async (id) => d().accounts.find((a) => a.id === id),
      create: async (input) => {
        if (d().accounts.some((a) => a.email === input.email)) {
          throw authError(409, 'EMAIL_TAKEN', 'taken');
        }
        const a: Account = { id: randomUUID(), ...input, failedAttempts: 0, lockedUntil: null };
        d().accounts.push(a);
        return a;
      },
      recordFailure: async (id, now) => {
        const a = d().accounts.find((x) => x.id === id)!;
        a.failedAttempts += 1;
        if (a.failedAttempts >= LOCKOUT_THRESHOLD) a.lockedUntil = new Date(now.getTime() + LOCKOUT_MS);
        return { failedAttempts: a.failedAttempts, lockedUntil: a.lockedUntil };
      },
      resetFailures: async (id) => {
        const a = d().accounts.find((x) => x.id === id)!;
        a.failedAttempts = 0;
        a.lockedUntil = null;
      },
      clearEndedLock: async (id, now) => {
        const a = d().accounts.find((x) => x.id === id)!;
        if (a.lockedUntil && a.lockedUntil <= now) {
          a.failedAttempts = 0;
          a.lockedUntil = null;
        }
      },
      createApplication: async (accountId, fullName, now) => {
        const app: PartnerApplication = {
          id: randomUUID(),
          accountId,
          fullName,
          status: 'pending',
          submittedAt: now,
        };
        d().applications.push(app);
        return app;
      },
      findApplicationByAccount: async (accountId) => d().applications.find((a) => a.accountId === accountId),
      approveApplication: async (id) => {
        const app = d().applications.find((a) => a.id === id && a.status === 'pending');
        if (app) app.status = 'approved';
        return !!app;
      },
      hasAdmin: async (email) => !!d().accounts.find((a) => a.email === email && a.roles.includes('admin')),
    };
    const tokens: TokensRepository = {
      createReset: async (hash, accountId, expiresAt) => {
        d().resets.set(hash, { accountId, expiresAt, usedAt: null });
      },
      findReset: async (hash) => d().resets.get(hash),
      claimReset: async (hash, now) => {
        const r = d().resets.get(hash);
        if (!r || r.usedAt || r.expiresAt <= now) return undefined;
        r.usedAt = now;
        return r.accountId;
      },
      createInvitation: async (hash, i) => {
        d().invitations.set(hash, { ...i, usedAt: null, accountId: null });
      },
      findInvitation: async (hash) => d().invitations.get(hash),
      claimInvitation: async (hash, now) => {
        const i = d().invitations.get(hash);
        if (!i || i.usedAt || i.expiresAt < now) return undefined;
        i.usedAt = now;
        return { email: i.email, role: i.role };
      },
      linkInvitationAccount: async (hash, accountId) => {
        d().invitations.get(hash)!.accountId = accountId;
      },
      hasOpenInvitation: async (email, now) =>
        [...d().invitations.values()].some((i) => i.email === email && !i.usedAt && i.expiresAt >= now),
    };
    const sessions: SessionsRepository = {
      create: async (jti, accountId, now) => {
        d().sessions.push({ jti, accountId, lastActivityAt: now, revokedAt: null });
      },
      touchIfActive: async (jti, now, activeAfter) => {
        const s = d().sessions.find((x) => x.jti === jti);
        if (!s || s.revokedAt || s.lastActivityAt <= activeAfter) return undefined;
        s.lastActivityAt = now;
        return { accountId: s.accountId, lastActivityAt: now };
      },
      revoke: async (jti, now) => {
        const s = d().sessions.find((x) => x.jti === jti);
        if (s) s.revokedAt = now;
      },
    };
    const outbox: OutboxRepository = {
      enqueue: async (m) => {
        d().outbox.push(m);
      },
    };
    this.repos = { accounts, tokens, sessions, outbox };
  }

  async run<T>(fn: (repos: Repos) => Promise<T>): Promise<T> {
    const snapshot = structuredClone(this.data);
    try {
      return await fn(this.repos);
    } catch (e) {
      this.data = snapshot;
      throw e;
    }
  }

  get outboxRows() {
    return this.data.outbox;
  }
}

/** Fake Auth0: users and passwords live here, never in the fake database. */
export class FakeIdentityProvider implements IdentityProvider {
  created: string[] = [];
  verifyCalls = 0;
  failCreate = false;
  users = new Map<string, { sub: string }>();
  passwords = new Map<string, string>();
  private n = 0;

  async createUser(email: string, password: string) {
    if (this.failCreate) throw new Error('auth0 down');
    const sub = `auth0|${email}`;
    this.created.push(email);
    this.users.set(email, { sub });
    this.passwords.set(sub, password);
    return { sub };
  }

  async verifyPassword(email: string, password: string) {
    this.verifyCalls += 1;
    const u = this.users.get(email);
    if (!u || this.passwords.get(u.sub) !== password) return null;
    this.n += 1;
    return { accessToken: `token-${this.n}`, jti: `jti-${this.n}`, expiresIn: 28_800 };
  }

  async setPassword(sub: string, password: string) {
    this.passwords.set(sub, password);
  }

  /** Registers a user without going through createUser (seeding). */
  seed(email: string, password: string) {
    const sub = `auth0|${email}`;
    this.users.set(email, { sub });
    this.passwords.set(sub, password);
    return sub;
  }
}
