import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { authError } from './auth.errors';

export interface TokenVerifier {
  verify(token: string): Promise<{ jti: string }>;
}

/** Accepts only Auth0-issued access tokens: signature, issuer and audience are checked (ADR-0006). */
@Injectable()
export class Auth0TokenVerifier implements TokenVerifier {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;

  async verify(token: string): Promise<{ jti: string }> {
    const domain = process.env.AUTH0_DOMAIN;
    const audience = process.env.AUTH0_AUDIENCE;
    if (!domain || !audience) throw authError(503, 'AUTH_NOT_CONFIGURED', 'AUTH0_DOMAIN and AUTH0_AUDIENCE are not set.');
    this.jwks ??= createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`));
    try {
      const { payload } = await jwtVerify(token, this.jwks, { issuer: `https://${domain}/`, audience });
      if (!payload.jti) throw new Error('no jti');
      return { jti: payload.jti };
    } catch {
      throw authError(401, 'SESSION_EXPIRED', 'Your session has ended. Sign in again.');
    }
  }
}
