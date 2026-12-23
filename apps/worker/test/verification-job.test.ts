import { describe, expect, it, vi } from 'vitest';
import {
  LocalDocumentChecker,
  VerificationPoller,
  createHttpApi,
  type PendingCheck,
} from '../src/verification-job.js';

const pdf = Buffer.from('%PDF-1.7 scan').toString('base64');
const garbage = Buffer.from('garbage').toString('base64');

const pending = (id: string, overrides: Partial<PendingCheck> = {}): PendingCheck => ({
  sellerId: id,
  taxRegistrationApplies: false,
  documents: [
    { kind: 'government_id', contentBase64: pdf },
    { kind: 'bank_statement', contentBase64: pdf },
  ],
  ...overrides,
});

describe('VerificationPoller', () => {
  it('posts a pass for readable documents (AC2)', async () => {
    const post = vi.fn(async () => {});
    const poller = new VerificationPoller({ pending: async () => [pending('s1')], post }, new LocalDocumentChecker());
    await poller.poll();
    expect(post).toHaveBeenCalledWith('/internal/verifications/s1/result', { outcome: 'pass' });
  });

  it('posts a fail when the tax ID is malformed (AC3)', async () => {
    const post = vi.fn(async () => {});
    const poller = new VerificationPoller(
      { pending: async () => [pending('s1', { taxRegistrationApplies: true, taxId: '!!' })], post },
      new LocalDocumentChecker(),
    );
    await poller.poll();
    expect(post).toHaveBeenCalledWith('/internal/verifications/s1/result', {
      outcome: 'fail',
      reasons: ['tax id format'],
    });
  });

  it('posts unreadable naming the document', async () => {
    const post = vi.fn(async () => {});
    const poller = new VerificationPoller(
      {
        pending: async () => [
          pending('s1', { documents: [{ kind: 'government_id', contentBase64: garbage }] }),
        ],
        post,
      },
      new LocalDocumentChecker(),
    );
    await poller.poll();
    expect(post).toHaveBeenCalledWith('/internal/verifications/s1/result', {
      outcome: 'unreadable',
      kind: 'government_id',
    });
  });

  it('posts one result per pending submission and keeps going when a post fails', async () => {
    const post = vi
      .fn<(path: string, body: unknown) => Promise<void>>()
      .mockRejectedValueOnce(new Error('api down'))
      .mockResolvedValue(undefined);
    const poller = new VerificationPoller(
      { pending: async () => [pending('s1'), pending('s2')], post },
      new LocalDocumentChecker(),
    );
    expect(await poller.poll()).toEqual({ posted: 1, failed: 1 });
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('reports a failed fetch of pending submissions without throwing', async () => {
    const poller = new VerificationPoller(
      { pending: async () => Promise.reject(new Error('api down')), post: vi.fn() },
      new LocalDocumentChecker(),
    );
    expect(await poller.poll()).toEqual({ posted: 0, failed: 1 });
  });
});

describe('createHttpApi', () => {
  it('sends the shared secret and throws on a non-2xx answer', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 500 }));
    const api = createHttpApi('http://api.test', 'fake-token', fetchImpl as unknown as typeof fetch);
    await expect(api.post('/internal/verifications/s1/result', { outcome: 'pass' })).rejects.toThrow('500');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://api.test/internal/verifications/s1/result');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer fake-token');
  });
});
