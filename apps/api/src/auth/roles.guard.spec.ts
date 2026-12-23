import { describe, expect, it } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

function guardFor(roles: string[] | undefined, required: string[]) {
  const reflector = { getAllAndOverride: () => required } as unknown as Reflector;
  const ctx = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ auth: roles && { roles } }) }),
  } as unknown as ExecutionContext;
  return () => new RolesGuard(reflector).canActivate(ctx);
}

describe('RolesGuard', () => {
  it('lets an admin create invitations and approve partners', () => {
    expect(guardFor(['admin'], ['admin'])()).toBe(true);
  });

  it('answers 403 to a buyer', () => {
    expect(guardFor(['buyer'], ['admin'])).toThrowError(expect.objectContaining({ status: 403 }));
  });

  it('passes a route that names no role', () => {
    expect(guardFor(['buyer'], [])()).toBe(true);
  });
});
