import { Body, Controller, Inject, Param, Post, UseFilters, UseGuards } from '@nestjs/common';
import type { Actor } from '../auth/actor';
import { ActorGuard } from '../auth/actor.guard';
import { CurrentActor } from '../auth/current-actor.decorator';
import { InvalidTransitionFilter } from './invalid-transition.filter';
import { VerificationService } from './verification.service';

/** Platform staff decisions; the approval screens belong to Platform Admin. */
@Controller('platform/sellers')
@UseGuards(ActorGuard)
@UseFilters(InvalidTransitionFilter)
export class PlatformVerificationController {
  constructor(@Inject(VerificationService) private readonly verification: VerificationService) {}

  @Post(':sellerId/approve')
  async approve(@CurrentActor() actor: Actor, @Param('sellerId') sellerId: string) {
    await this.verification.approve(actor, sellerId);
    return { ok: true };
  }

  @Post(':sellerId/reject')
  async reject(
    @CurrentActor() actor: Actor,
    @Param('sellerId') sellerId: string,
    @Body() body: { reason: string },
  ) {
    await this.verification.reject(actor, sellerId, body?.reason);
    return { ok: true };
  }
}
