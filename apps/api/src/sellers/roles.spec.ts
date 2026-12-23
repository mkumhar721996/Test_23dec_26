import { describe, expect, it } from 'vitest';
import { canAddStaff } from './roles';

describe('canAddStaff', () => {
  it('allows only the owner (AC13, AC14)', () => {
    expect(canAddStaff('owner')).toBe(true);
    expect(canAddStaff('manager')).toBe(false);
    expect(canAddStaff('staff')).toBe(false);
  });
});
