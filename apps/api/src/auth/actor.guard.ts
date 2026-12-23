import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ACTOR_RESOLVER, type ActorRequest, type ActorResolver } from './actor';

@Injectable()
export class ActorGuard implements CanActivate {
  constructor(@Inject(ACTOR_RESOLVER) private readonly resolver: ActorResolver) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ActorRequest>();
    const actor = await this.resolver.resolve(request);
    if (!actor) throw new UnauthorizedException('Sign in to continue.');
    request.actor = actor;
    return true;
  }
}
