import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Actor, ActorRequest } from './actor';

export const CurrentActor = createParamDecorator((_data: unknown, context: ExecutionContext): Actor => {
  const actor = context.switchToHttp().getRequest<ActorRequest>().actor;
  if (!actor) throw new Error('ActorGuard must run before CurrentActor is read.');
  return actor;
});
