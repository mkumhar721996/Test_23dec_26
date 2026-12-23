import { CanActivate, ExecutionContext, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { authError } from './auth.errors';

const ROLES_KEY = 'roles';

/** Names the roles allowed on a route; `RolesGuard` enforces it after `SessionGuard`. */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;
    const roles: string[] = context.switchToHttp().getRequest().auth?.roles ?? [];
    if (!required.some((role) => roles.includes(role))) {
      throw authError(403, 'FORBIDDEN', 'You do not have access to this.');
    }
    return true;
  }
}
