import { describe, expect, it } from 'vitest';
import { JobQueue } from '../src/worker.js';

describe('JobQueue', () => {
  it('runs queued jobs in order', async () => {
    const order: string[] = [];
    const q = new JobQueue();
    q.enqueue({ id: 'a', run: async () => void order.push('a') });
    q.enqueue({ id: 'b', run: async () => void order.push('b') });
    expect(await q.drain()).toBe(2);
    expect(order).toEqual(['a', 'b']);
    expect(q.size).toBe(0);
  });
});
