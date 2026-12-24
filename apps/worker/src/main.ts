import { createServer } from 'node:http';
import { LocalDocumentChecker, VerificationPoller, createHttpApi } from './verification-job.js';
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

const apiUrl = process.env.COMMERCE_API_URL;
const apiToken = process.env.INTERNAL_API_TOKEN;
if (apiUrl && apiToken) {
  const poller = new VerificationPoller(createHttpApi(apiUrl, apiToken), new LocalDocumentChecker());
  const pollSeconds = Number(process.env.VERIFICATION_POLL_SECONDS ?? '15');
  setInterval(() => {
    queue.enqueue({
      id: 'verification-poll',
      run: async () => {
        const summary = await poller.poll();
        if (summary.posted || summary.failed) console.log(JSON.stringify({ event: 'verification_poll', ...summary }));
      },
    });
    void queue.drain();
  }, pollSeconds * 1000);
}
