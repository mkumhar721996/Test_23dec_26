import { Injectable, Logger } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { authError } from './auth.errors';

export interface TokenVerifier {
  verify(token: string): Promise<{ jti: string }>;
}

/** Accepts only Auth0-issued access tokens: signature, issuer and audience are checked (ADR-0006). */
@Injectable()
export class Auth0TokenVerifier implements TokenVerifier {
  private readonly logger = new Logger(Auth0TokenVerifier.name);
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
    } catch (e) {
      // Never log the token. JWKS/network failures look like expiry to the client but are ours to fix.
      const code = (e as { code?: string }).code ?? (e as Error).name;
      const expected = ['ERR_JWT_EXPIRED', 'ERR_JWS_INVALID', 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED'].includes(code);
      this.logger[expected ? 'warn' : 'error'](`token verification failed reason=${code}`);
      throw authError(401, 'SESSION_EXPIRED', 'Your session has ended. Sign in again.');
    }
  }
}
