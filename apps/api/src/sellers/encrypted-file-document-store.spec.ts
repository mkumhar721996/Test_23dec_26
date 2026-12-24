import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { EncryptedFileDocumentStore } from './encrypted-file-document-store';

describe('EncryptedFileDocumentStore', () => {
  let dir: string;
  let store: EncryptedFileDocumentStore;
  const key = randomBytes(32).toString('base64');

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'docs-'));
    store = new EncryptedFileDocumentStore(dir, key);
  });

  it('writes ciphertext and reads the plaintext back (AC15)', async () => {
    const plain = Buffer.from('%PDF-1.7 government id scan');
    const { key: docKey, storedAt } = await store.put('s1', 'government_id', plain);

    const files = await readdir(dir);
    expect(files).toHaveLength(1);
    const onDisk = await readFile(join(dir, files[0]));
    expect(onDisk.equals(plain)).toBe(false);
    expect(onDisk.includes(plain)).toBe(false);
    expect((await store.get(docKey)).equals(plain)).toBe(true);
    expect(storedAt).toBeInstanceOf(Date);
  });

  it('detects tampering with the stored file', async () => {
    const { key: docKey } = await store.put('s1', 'government_id', Buffer.from('secret'));
    const [file] = await readdir(dir);
    const bytes = await readFile(join(dir, file));
    bytes[bytes.length - 1] ^= 0xff;
    await (await import('node:fs/promises')).writeFile(join(dir, file), bytes);
    await expect(store.get(docKey)).rejects.toThrow();
  });

  it('refuses a key that is not 32 bytes', () => {
    expect(() => new EncryptedFileDocumentStore(dir, 'c2hvcnQ=')).toThrow(/32 bytes/);
  });

  it('refuses a key path outside the storage directory', async () => {
    await expect(store.get('../../etc/passwd')).rejects.toThrow();
  });
});
