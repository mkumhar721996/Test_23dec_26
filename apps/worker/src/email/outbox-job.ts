import type { Pool } from 'pg';
import type { Job } from '../worker.js';
import type { Mailer } from './mailer.js';
import { render, type TemplateName } from './templates.js';

export interface OutboxRow {
  id: string;
  toEmail: string;
  template: TemplateName;
  payload: Record<string, unknown>;
  sentAt: Date | null;
  attempts: number;
}

export interface OutboxStore {
  /** Locks unsent rows for the callback, then records its outcomes (attempt counted, sent marked). */
  claimUnsent(
    handle: (rows: OutboxRow[]) => Promise<Array<{ id: string; sent: boolean }>>,
  ): Promise<void>;
}

export function createOutboxJob(deps: { store: OutboxStore; mailer: Mailer; webBaseUrl: string }): Job {
  return {
    id: 'email-outbox',
    run: () =>
      deps.store.claimUnsent(async (rows) => {
        const outcomes: Array<{ id: string; sent: boolean }> = [];
        for (const row of rows) {
          try {
            const message = render(row.template, row.payload, deps.webBaseUrl);
            await deps.mailer.send({ to: row.toEmail, ...message });
            outcomes.push({ id: row.id, sent: true });
          } catch (e) {
            const level = row.attempts >= 5 ? 'warn' : 'error';
            console[level](
              JSON.stringify({ event: 'mail_send_failed', rowId: row.id, template: row.template, attempts: row.attempts + 1, reason: (e as Error).message }),
            );
            outcomes.push({ id: row.id, sent: false });
          }
        }
        return outcomes;
      }),
  };
}

/** PostgreSQL store: the worker touches only `email_outbox`, claiming rows with skip locked. */
export class PgOutboxStore implements OutboxStore {
  constructor(private readonly pool: Pool) {}

  async claimUnsent(handle: Parameters<OutboxStore['claimUnsent']>[0]): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const { rows } = await client.query(
        `select id, to_email, template, payload, sent_at, attempts from email_outbox
         where sent_at is null order by created_at limit 20 for update skip locked`,
      );
      const outcomes = await handle(
        rows.map((r) => ({
          id: r.id,
          toEmail: r.to_email,
          template: r.template,
          payload: r.payload,
          sentAt: r.sent_at,
          attempts: r.attempts,
        })),
      );
      for (const { id, sent } of outcomes) {
        // A sent row drops its token: the database then never holds a usable link.
        await client.query(
          `update email_outbox set attempts = attempts + 1,
             sent_at = case when $2 then now() else sent_at end,
             payload = case when $2 then '{}'::jsonb else payload end
           where id = $1`,
          [id, sent],
        );
      }
      await client.query('commit');
    } catch (e) {
      await client.query('rollback');
      throw e;
    } finally {
      client.release();
    }
  }
}
