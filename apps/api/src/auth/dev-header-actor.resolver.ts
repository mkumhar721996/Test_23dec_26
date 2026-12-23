import type { Actor, ActorRequest, ActorResolver } from './actor';
import type { SellerRepository } from '../sellers/seller.repository';

const header = (request: ActorRequest, name: string): string | undefined => {
  const value = request.headers[name];
  return Array.isArray(value) ? value[0] : value;
};

/**
 * Dev-only stand-in until Identity delivers Auth0 token validation: trusts headers
 * set by the caller, so it is active only when ALLOW_DEV_ACTOR=true.
 */
export class DevHeaderActorResolver implements ActorResolver {
  constructor(
    private readonly repo: SellerRepository,
    private readonly enabled: boolean,
  ) {}

  async resolve(request: ActorRequest): Promise<Actor | null> {
    const userId = header(request, 'x-dev-user-id');
    if (!this.enabled || !userId) return null;
    const email = header(request, 'x-dev-user-email');
    const membership = email ? await this.repo.findMembershipByEmail(email) : undefined;
    return {
      userId,
      email,
      name: header(request, 'x-dev-user-name'),
      sellerId: membership?.sellerId,
      role: membership?.role,
      platformStaff: header(request, 'x-dev-platform-staff') === 'true',
    };
  }
}
