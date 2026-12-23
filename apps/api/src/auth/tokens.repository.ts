import type { Queryable } from '../db/database.module';

export interface InvitationRecord {
  email: string;
  role: 'warehouse_staff' | 'admin';
  invitedBy: string | null;
  createdAt: Date;
  expiresAt: Date;
  usedAt: Date | null;
  accountId: string | null;
}

export interface ResetRecord {
  accountId: string;
  expiresAt: Date;
  usedAt: Date | null;
}

/** Reset and invitation tokens, always keyed by the sha-256 hash of the link token. */
export interface TokensRepository {
  createReset(hash: string, accountId: string, expiresAt: Date): Promise<void>;
  findReset(hash: string): Promise<ResetRecord | undefined>;
  /** Consumes the token in one conditional update; returns the account id, or undefined if dead. */
  claimReset(hash: string, now: Date): Promise<string | undefined>;
  createInvitation(hash: string, invitation: Omit<InvitationRecord, 'usedAt' | 'accountId'>): Promise<void>;
  findInvitation(hash: string): Promise<InvitationRecord | undefined>;
  claimInvitation(
    hash: string,
    now: Date,
  ): Promise<{ email: string; role: InvitationRecord['role'] } | undefined>;
  linkInvitationAccount(hash: string, accountId: string): Promise<void>;
  hasOpenInvitation(email: string, now: Date): Promise<boolean>;
}

export class PgTokensRepository implements TokensRepository {
  constructor(private readonly db: Queryable) {}

  async createReset(hash: string, accountId: string, expiresAt: Date): Promise<void> {
    await this.db.query(
      'insert into password_reset_tokens (token_hash, account_id, expires_at) values ($1, $2, $3)',
      [hash, accountId, expiresAt],
    );
  }

  async findReset(hash: string): Promise<ResetRecord | undefined> {
    const { rows } = await this.db.query(
      'select account_id, expires_at, used_at from password_reset_tokens where token_hash = $1',
      [hash],
    );
    const r = rows[0];
    return r && { accountId: r.account_id, expiresAt: r.expires_at, usedAt: r.used_at };
  }

  async claimReset(hash: string, now: Date): Promise<string | undefined> {
    const { rows } = await this.db.query(
      `update password_reset_tokens set used_at = $2
       where token_hash = $1 and used_at is null and expires_at > $2
       returning account_id`,
      [hash, now],
    );
    return rows[0]?.account_id;
  }

  async createInvitation(
    hash: string,
    i: Omit<InvitationRecord, 'usedAt' | 'accountId'>,
  ): Promise<void> {
    await this.db.query(
      `insert into invitations (token_hash, email, role, invited_by, created_at, expires_at)
       values ($1, $2, $3, $4, $5, $6)`,
      [hash, i.email, i.role, i.invitedBy, i.createdAt, i.expiresAt],
    );
  }

  async findInvitation(hash: string): Promise<InvitationRecord | undefined> {
    const { rows } = await this.db.query(
      `select email, role, invited_by, created_at, expires_at, used_at, account_id
       from invitations where token_hash = $1`,
      [hash],
    );
    const r = rows[0];
    return (
      r && {
        email: r.email,
        role: r.role,
        invitedBy: r.invited_by,
        createdAt: r.created_at,
        expiresAt: r.expires_at,
        usedAt: r.used_at,
        accountId: r.account_id,
      }
    );
  }

  async claimInvitation(hash: string, now: Date) {
    const { rows } = await this.db.query(
      `update invitations set used_at = $2
       where token_hash = $1 and used_at is null and expires_at >= $2
       returning email, role`,
      [hash, now],
    );
    return rows[0] as { email: string; role: InvitationRecord['role'] } | undefined;
  }

  async linkInvitationAccount(hash: string, accountId: string): Promise<void> {
    await this.db.query('update invitations set account_id = $2 where token_hash = $1', [hash, accountId]);
  }

  async hasOpenInvitation(email: string, now: Date): Promise<boolean> {
    const { rows } = await this.db.query(
      'select 1 from invitations where email = $1 and used_at is null and expires_at >= $2 limit 1',
      [email, now],
    );
    return rows.length > 0;
  }
}
