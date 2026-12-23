import type { Queryable } from '../db/database.module';
import { LOCKOUT_MS, LOCKOUT_THRESHOLD } from './auth.constants';
import { authError } from './auth.errors';

export interface Account {
  id: string;
  email: string;
  auth0Sub: string;
  roles: string[];
  failedAttempts: number;
  lockedUntil: Date | null;
}

export interface PartnerApplication {
  id: string;
  accountId: string;
  fullName: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: Date;
}

export interface AccountsRepository {
  findByEmail(email: string): Promise<Account | undefined>;
  findById(id: string): Promise<Account | undefined>;
  /** Throws 409 EMAIL_TAKEN when the email already has an account. */
  create(input: { email: string; auth0Sub: string; roles: string[] }): Promise<Account>;
  /**
   * Reserves one password attempt before the password is checked, in one atomic statement: refused
   * (`granted: false`) while locked, otherwise counts the attempt (restarting the count once a lock
   * has ended) and starts the lockout at the threshold. A successful sign-in resets it.
   */
  claimAttempt(
    id: string,
    now: Date,
  ): Promise<{ granted: boolean; failedAttempts: number; lockedUntil: Date | null }>;
  resetFailures(id: string): Promise<void>;
  createApplication(accountId: string, fullName: string, now: Date): Promise<PartnerApplication>;
  findApplicationByAccount(accountId: string): Promise<PartnerApplication | undefined>;
  approveApplication(id: string, adminId: string, now: Date): Promise<boolean>;
  hasAdmin(email: string): Promise<boolean>;
}

const ACCOUNT_SQL = `select a.id, a.email, a.auth0_sub, a.failed_attempts, a.locked_until,
  coalesce(array_agg(r.role order by r.role) filter (where r.role is not null), '{}') as roles
  from accounts a left join account_roles r on r.account_id = a.id`;

function toAccount(r: any): Account {
  return {
    id: r.id,
    email: r.email,
    auth0Sub: r.auth0_sub,
    roles: r.roles,
    failedAttempts: r.failed_attempts,
    lockedUntil: r.locked_until,
  };
}

function toApplication(r: any): PartnerApplication {
  return {
    id: r.id,
    accountId: r.account_id,
    fullName: r.full_name,
    status: r.status,
    submittedAt: r.submitted_at,
  };
}

export class PgAccountsRepository implements AccountsRepository {
  constructor(private readonly db: Queryable) {}

  async findByEmail(email: string) {
    const { rows } = await this.db.query(`${ACCOUNT_SQL} where a.email = $1 group by a.id`, [email]);
    return rows[0] && toAccount(rows[0]);
  }

  async findById(id: string) {
    const { rows } = await this.db.query(`${ACCOUNT_SQL} where a.id = $1 group by a.id`, [id]);
    return rows[0] && toAccount(rows[0]);
  }

  async create(input: { email: string; auth0Sub: string; roles: string[] }): Promise<Account> {
    let id: string;
    try {
      const { rows } = await this.db.query(
        'insert into accounts (auth0_sub, email) values ($1, $2) returning id',
        [input.auth0Sub, input.email],
      );
      id = rows[0].id;
    } catch (e) {
      if ((e as { code?: string }).code === '23505') {
        throw authError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
      }
      throw e;
    }
    await this.db.query('insert into account_roles (account_id, role) select $1, unnest($2::text[])', [
      id,
      input.roles,
    ]);
    return (await this.findById(id))!;
  }

  async claimAttempt(id: string, now: Date) {
    // The row lock serialises concurrent claims; the loser re-checks the where clause on the new row.
    const { rows } = await this.db.query(
      `update accounts set
         failed_attempts = (case when locked_until <= $2 then 0 else failed_attempts end) + 1,
         locked_until = case
           when (case when locked_until <= $2 then 0 else failed_attempts end) + 1 >= $3
             then $2::timestamptz + ($4 * interval '1 millisecond')
           else null end
       where id = $1 and (locked_until is null or locked_until <= $2)
       returning failed_attempts, locked_until`,
      [id, now, LOCKOUT_THRESHOLD, LOCKOUT_MS],
    );
    if (rows[0]) {
      return { granted: true, failedAttempts: rows[0].failed_attempts, lockedUntil: rows[0].locked_until };
    }
    const current = await this.findById(id);
    return { granted: false, failedAttempts: current?.failedAttempts ?? 0, lockedUntil: current?.lockedUntil ?? null };
  }

  async resetFailures(id: string): Promise<void> {
    await this.db.query(
      'update accounts set failed_attempts = 0, locked_until = null where id = $1 and failed_attempts > 0',
      [id],
    );
  }

  async createApplication(accountId: string, fullName: string, now: Date) {
    const { rows } = await this.db.query(
      `insert into partner_applications (account_id, full_name, submitted_at)
       values ($1, $2, $3) returning *`,
      [accountId, fullName, now],
    );
    return toApplication(rows[0]);
  }

  async findApplicationByAccount(accountId: string) {
    const { rows } = await this.db.query('select * from partner_applications where account_id = $1', [
      accountId,
    ]);
    return rows[0] && toApplication(rows[0]);
  }

  async approveApplication(id: string, adminId: string, now: Date): Promise<boolean> {
    const { rowCount } = await this.db.query(
      `update partner_applications set status = 'approved', decided_at = $3, decided_by = $2
       where id = $1 and status = 'pending'`,
      [id, adminId, now],
    );
    return (rowCount ?? 0) > 0;
  }

  async hasAdmin(email: string): Promise<boolean> {
    const { rows } = await this.db.query(
      `select 1 from accounts a join account_roles r on r.account_id = a.id
       where a.email = $1 and r.role = 'admin'`,
      [email],
    );
    return rows.length > 0;
  }
}
