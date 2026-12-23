export interface IdentityProvider {
  createUser(email: string, password: string): Promise<{ sub: string }>;
  verifyPassword(
    email: string,
    password: string,
  ): Promise<{ accessToken: string; jti: string; expiresIn: number } | null>;
  setPassword(sub: string, password: string): Promise<void>;
}
