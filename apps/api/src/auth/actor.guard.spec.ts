import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ActorGuard } from './actor.guard';
import { DevHeaderActorResolver } from './dev-header-actor.resolver';
import { InMemorySellerRepository } from '../sellers/in-memory-seller.repository';
import type { ActorRequest } from './actor';

const contextFor = (request: ActorRequest) =>
  ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext;

describe('ActorGuard with the dev header resolver', () => {
  const repo = new InMemorySellerRepository();

  it('refuses every request when the dev actor is not enabled', async () => {
    const guard = new ActorGuard(new DevHeaderActorResolver(repo, false));
    await expect(
      guard.canActivate(contextFor({ headers: { 'x-dev-user-id': 'u1' } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses a request without a user id', async () => {
    const guard = new ActorGuard(new DevHeaderActorResolver(repo, true));
    await expect(guard.canActivate(contextFor({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('attaches the actor with its seller membership and platform flag', async () => {
    await repo.addStaff({
      sellerId: 's1',
      name: 'Maria',
      email: 'maria@x.example',
      role: 'owner',
      addedAt: new Date(),
    });
    const guard = new ActorGuard(new DevHeaderActorResolver(repo, true));
    const request: ActorRequest = {
      headers: { 'x-dev-user-id': 'u1', 'x-dev-user-email': 'maria@x.example', 'x-dev-user-name': 'Maria' },
    };
    expect(await guard.canActivate(contextFor(request))).toBe(true);
    expect(request.actor).toEqual({
      userId: 'u1',
      email: 'maria@x.example',
      name: 'Maria',
      sellerId: 's1',
      role: 'owner',
      platformStaff: false,
    });
  });

  it('marks platform staff from the header', async () => {
    const guard = new ActorGuard(new DevHeaderActorResolver(repo, true));
    const request: ActorRequest = {
      headers: { 'x-dev-user-id': 'p1', 'x-dev-platform-staff': 'true' },
    };
    await guard.canActivate(contextFor(request));
    expect(request.actor?.platformStaff).toBe(true);
  });
});
