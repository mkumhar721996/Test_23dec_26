import { describe, expect, it } from 'vitest';
import { createOutboxJob, type OutboxRow, type OutboxStore } from '../src/email/outbox-job.js';
import type { Mailer, Message } from '../src/email/mailer.js';
import { render } from '../src/email/templates.js';

class FakeStore implements OutboxStore {
  constructor(public rows: OutboxRow[]) {}
  async claimUnsent(handle: Parameters<OutboxStore['claimUnsent']>[0]) {
    const outcomes = await handle(this.rows.filter((r) => !r.sentAt));
    for (const { id, sent } of outcomes) {
      const r = this.rows.find((x) => x.id === id)!;
      r.attempts += 1;
      if (sent) r.sentAt = new Date();
    }
  }
}

class FakeMailer implements Mailer {
  sent: Message[] = [];
  fail = false;
  async send(m: Message) {
    if (this.fail) throw new Error('smtp down');
    this.sent.push(m);
  }
}

const row = (): OutboxRow => ({
  id: 'r1',
  toEmail: 'amara@example.com',
  template: 'password-reset',
  payload: { token: 'abc' },
  sentAt: null,
  attempts: 0,
});

describe('outbox email job', () => {
  it('sends each unsent row once and marks it sent', async () => {
    const store = new FakeStore([row()]);
    const mailer = new FakeMailer();
    const job = createOutboxJob({ store, mailer, webBaseUrl: 'http://web.test' });
    await job.run();
    await job.run();
    expect(mailer.sent.map((m) => m.to)).toEqual(['amara@example.com']);
    expect(mailer.sent[0].text).toContain('http://web.test/reset-password?token=abc');
    expect(store.rows[0].sentAt).toBeTruthy();
  });

  it('leaves a failed row unsent with attempts incremented', async () => {
    const store = new FakeStore([row()]);
    const mailer = new FakeMailer();
    mailer.fail = true;
    await createOutboxJob({ store, mailer, webBaseUrl: 'http://web.test' }).run();
    expect(store.rows[0].sentAt).toBeNull();
    expect(store.rows[0].attempts).toBe(1);
  });

  it('builds the invitation link', () => {
    const m = render('invitation', { token: 't1', role: 'admin' }, 'http://web.test');
    expect(m.text).toContain('http://web.test/accept-invitation?token=t1');
  });
});
