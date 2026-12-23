import type { Queryable } from '../db/database.module';

export type EmailTemplate = 'password-reset' | 'invitation';

export interface OutboxMessage {
  toEmail: string;
  template: EmailTemplate;
  payload: Record<string, unknown>;
}

/** The API only inserts rows; the Background Worker sends them (ADR-0003). */
export interface OutboxRepository {
  enqueue(message: OutboxMessage): Promise<void>;
}

export class PgOutboxRepository implements OutboxRepository {
  constructor(private readonly db: Queryable) {}

  async enqueue(message: OutboxMessage): Promise<void> {
    await this.db.query('insert into email_outbox (to_email, template, payload) values ($1, $2, $3)', [
      message.toEmail,
      message.template,
      JSON.stringify(message.payload),
    ]);
  }
}
