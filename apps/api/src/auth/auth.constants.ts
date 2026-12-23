export const LOCKOUT_THRESHOLD = 5;
export const LOCKOUT_MS = 15 * 60_000;
export const INACTIVITY_MS = 30 * 60_000;
export const RESET_TTL_MS = 24 * 3_600_000;
export const INVITATION_TTL_MS = 7 * 86_400_000;
export const MIN_PASSWORD_LENGTH = 10;

export const CLOCK = Symbol('CLOCK');
export const UNIT_OF_WORK = Symbol('UNIT_OF_WORK');
export const IDENTITY_PROVIDER = Symbol('IDENTITY_PROVIDER');
export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');

export type Role = 'buyer' | 'seller' | 'warehouse_staff' | 'admin' | 'delivery_partner';

const AREAS: Record<Role, string> = {
  buyer: '/area/buyer',
  seller: '/area/seller',
  warehouse_staff: '/area/warehouse',
  admin: '/area/admin',
  delivery_partner: '/area/partner',
};

/** The landing area of an account: the first role decides it. */
export function areaForRoles(roles: string[]): string {
  return AREAS[roles[0] as Role] ?? '/area/buyer';
}
