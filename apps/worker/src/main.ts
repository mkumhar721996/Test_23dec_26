import { createServer } from 'node:http';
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
