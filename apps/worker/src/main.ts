import { createServer } from 'node:http';
import { Pool } from 'pg';
import { createMailer } from './email/mailer.js';
import { createOutboxJob, PgOutboxStore } from './email/outbox-job.js';
import { JobQueue } from './worker.js';

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const host = arg('host', '127.0.0.1');
const port = Number(arg('port', process.env.PORT ?? '3000'));
const queue = new JobQueue();

const server = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', queued: queue.size }));
    return;
  }
  res.writeHead(404).end();
});

server.listen(port, host, () => {
  console.log(`worker listening on http://${host}:${port}`);
});

// Email outbox: enqueue the send job on an interval and drain the queue (ADR-0003).
if (process.env.DATABASE_URL) {
  const outbox = createOutboxJob({
    store: new PgOutboxStore(new Pool({ connectionString: process.env.DATABASE_URL })),
    mailer: createMailer(),
    webBaseUrl: process.env.WEB_BASE_URL ?? 'http://localhost:3001',
  });
  let draining = false;
  setInterval(() => {
    if (draining) return;
    draining = true;
    queue.enqueue(outbox);
    queue.drain().catch((e) => console.error(e)).finally(() => (draining = false));
  }, Number(process.env.OUTBOX_POLL_MS ?? 5000));
} else {
  console.log('DATABASE_URL is not set: the email outbox job is off');
}
