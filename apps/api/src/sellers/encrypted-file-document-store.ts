import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { DocumentStore } from './document-store';
import type { DocumentKind } from './seller.repository';

const IV_LENGTH = 12;
const TAG_LENGTH = 16;

/** AES-256-GCM files in a local directory (ADR-0007: no cloud storage). */
export class EncryptedFileDocumentStore implements DocumentStore {
  private readonly key: Buffer;

  constructor(
    private readonly dir: string,
    base64Key: string,
  ) {
    this.key = Buffer.from(base64Key, 'base64');
    if (this.key.length !== 32) {
      throw new Error('DOCUMENT_ENCRYPTION_KEY must be 32 bytes, base64 encoded.');
    }
  }

  async put(_sellerId: string, _kind: DocumentKind, bytes: Buffer) {
    const key = `${randomUUID()}.enc`;
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const body = Buffer.concat([cipher.update(bytes), cipher.final()]);
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, key), Buffer.concat([iv, cipher.getAuthTag(), body]), { mode: 0o600 });
    return { key, storedAt: new Date() };
  }

  async delete(key: string): Promise<void> {
    if (basename(key) !== key) throw new Error('Invalid document key.');
    await rm(join(this.dir, key), { force: true });
  }

  async get(key: string): Promise<Buffer> {
    if (basename(key) !== key) throw new Error('Invalid document key.');
    const file = await readFile(join(this.dir, key));
    const decipher = createDecipheriv('aes-256-gcm', this.key, file.subarray(0, IV_LENGTH));
    decipher.setAuthTag(file.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH));
    return Buffer.concat([decipher.update(file.subarray(IV_LENGTH + TAG_LENGTH)), decipher.final()]);
  }
}
