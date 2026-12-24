import type { StaffRole } from '../sellers/roles';

/** The caller of a request, as resolved by the Identity layer. */
export type Actor = {
  userId: string;
  name?: string;
  email?: string;
  sellerId?: string;
  role?: StaffRole;
  platformStaff: boolean;
};

export type ActorRequest = { headers: Record<string, string | string[] | undefined>; actor?: Actor };

/** Port: Identity (Auth0 token validation) will replace the dev-only resolver. */
export interface ActorResolver {
  resolve(request: ActorRequest): Promise<Actor | null>;
}

export const ACTOR_RESOLVER = Symbol('ACTOR_RESOLVER');
