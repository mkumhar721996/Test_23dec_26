export type StaffRole = 'owner' | 'manager' | 'staff';

export const STAFF_ROLES: StaffRole[] = ['owner', 'manager', 'staff'];

/** Only the owner manages staff users. */
export function canAddStaff(role: StaffRole): boolean {
  return role === 'owner';
}
