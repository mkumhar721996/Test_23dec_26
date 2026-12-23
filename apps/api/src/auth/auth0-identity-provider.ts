import { Injectable } from '@nestjs/common';
import { decodeJwt } from 'jose';
import { authError } from './auth.errors';
import type { IdentityProvider } from './identity-provider';

const TIMEOUT_MS = 10_000;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw authError(503, 'AUTH_NOT_CONFIGURED', `${name} is not set.`);
  return value;
}

/** Auth0 holds every password (ADR-0008); this adapter is the only code that sees one. */
@Injectable()
export class Auth0IdentityProvider implements IdentityProvider {
  private get base() {
    return `https://${env('AUTH0_DOMAIN')}`;
  }

  private get connection() {
    return process.env.AUTH0_CONNECTION ?? 'Username-Password-Authentication';
  }

  private async post(path: string, body: Record<string, unknown>) {
    return fetch(`${this.base}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }

  async createUser(email: string, password: string): Promise<{ sub: string }> {
    const res = await this.post('/dbconnections/signup', {
      client_id: env('AUTH0_CLIENT_ID'),
      email,
      password,
      connection: this.connection,
    });
    if (res.status === 400) {
      const body = (await res.json()) as { code?: string };
      if (body.code === 'user_exists') {
        throw authError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
      }
    }
    if (res.status === 400) throw authError(400, 'INVALID_SIGNUP', 'The email or password was not accepted.');
    if (!res.ok) throw authError(502, 'IDENTITY_PROVIDER_ERROR', 'Could not create the account. Try again.');
    const body = (await res.json()) as { _id: string };
    return { sub: `auth0|${body._id}` };
  }

  async verifyPassword(email: string, password: string) {
    const res = await this.post('/oauth/token', {
      grant_type: 'http://auth0.com/oauth/grant-type/password-realm',
      realm: this.connection,
      username: email,
      password,
      client_id: env('AUTH0_CLIENT_ID'),
      client_secret: env('AUTH0_CLIENT_SECRET'),
      audience: env('AUTH0_AUDIENCE'),
    });
    if (res.status === 400 || res.status === 401 || res.status === 403) return null;
    if (!res.ok) throw authError(502, 'IDENTITY_PROVIDER_ERROR', 'Sign-in is unavailable. Try again.');
    const body = (await res.json()) as { access_token: string; expires_in: number };
    const { jti } = decodeJwt(body.access_token);
    if (!jti) throw authError(502, 'IDENTITY_PROVIDER_ERROR', 'Sign-in is unavailable. Try again.');
    return { accessToken: body.access_token, jti, expiresIn: body.expires_in };
  }

  async setPassword(sub: string, password: string): Promise<void> {
    const tokenRes = await this.post('/oauth/token', {
      grant_type: 'client_credentials',
      client_id: env('AUTH0_MGMT_CLIENT_ID'),
      client_secret: env('AUTH0_MGMT_CLIENT_SECRET'),
      audience: `${this.base}/api/v2/`,
    });
    if (!tokenRes.ok) throw authError(502, 'IDENTITY_PROVIDER_ERROR', 'Could not update the password. Try again.');
    const { access_token } = (await tokenRes.json()) as { access_token: string };
    const res = await fetch(`${this.base}/api/v2/users/${encodeURIComponent(sub)}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ password, connection: this.connection }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw authError(502, 'IDENTITY_PROVIDER_ERROR', 'Could not update the password. Try again.');
  }
}
