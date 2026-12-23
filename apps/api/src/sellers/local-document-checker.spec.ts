import { describe, expect, it } from 'vitest';
import { LocalDocumentChecker } from './local-document-checker';

const pdf = Buffer.from('%PDF-1.7 content');
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from('data')]);
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('data')]);

describe('LocalDocumentChecker', () => {
  const checker = new LocalDocumentChecker();

  it('flags bytes without a PDF/JPEG/PNG signature as unreadable (AC12)', async () => {
    expect(await checker.check({ kind: 'government_id', bytes: Buffer.from('garbage') })).toEqual({
      outcome: 'unreadable',
      kind: 'government_id',
    });
  });

  it('flags an empty file as unreadable', async () => {
    expect(await checker.check({ kind: 'bank_statement', bytes: Buffer.alloc(0) })).toEqual({
      outcome: 'unreadable',
      kind: 'bank_statement',
    });
  });

  it.each([pdf, png, jpg])('accepts a readable file', async (bytes) => {
    expect(await checker.check({ kind: 'government_id', bytes })).toEqual({ outcome: 'pass' });
  });

  it('passes a submission with readable documents and no tax need', async () => {
    expect(
      await checker.checkSubmission({
        documents: [{ kind: 'government_id', bytes: pdf }],
        taxRegistrationApplies: false,
      }),
    ).toEqual({ outcome: 'pass' });
  });

  it('reports the first unreadable document', async () => {
    expect(
      await checker.checkSubmission({
        documents: [
          { kind: 'government_id', bytes: pdf },
          { kind: 'bank_statement', bytes: Buffer.from('x') },
        ],
        taxRegistrationApplies: false,
      }),
    ).toEqual({ outcome: 'unreadable', kind: 'bank_statement' });
  });

  it('fails a malformed tax ID where tax registration applies (AC3)', async () => {
    const result = await checker.checkSubmission({
      documents: [{ kind: 'government_id', bytes: pdf }],
      taxId: '!!',
      taxRegistrationApplies: true,
    });
    expect(result).toEqual({ outcome: 'fail', reasons: ['tax id format'] });
  });

  it('passes a well-formed tax ID', async () => {
    const result = await checker.checkSubmission({
      documents: [{ kind: 'government_id', bytes: pdf }],
      taxId: 'CA 8231 5567 RT0001',
      taxRegistrationApplies: true,
    });
    expect(result).toEqual({ outcome: 'pass' });
  });
});
