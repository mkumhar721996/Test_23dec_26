import { createHash, randomBytes } from 'node:crypto';
import { MIN_PASSWORD_LENGTH } from './auth.constants';
import { authError } from './auth.errors';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function requireEmail(email: unknown): string {
  const value = typeof email === 'string' ? normalizeEmail(email) : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw authError(400, 'INVALID_EMAIL', 'Enter a valid email address.');
  }
  return value;
}

export function requirePassword(password: unknown): string {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw authError(400, 'WEAK_PASSWORD', `Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  return password;
}

/** A random link token and the sha-256 hash that is the only form the database keeps. */
export function newLinkToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashToken(token) };
}

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
