import { Body, Controller, Get, Inject, Post, UseGuards } from '@nestjs/common';
import type { Actor } from '../auth/actor';
import { ActorGuard } from '../auth/actor.guard';
import { CurrentActor } from '../auth/current-actor.decorator';
import { StaffService, type NewStaffUser } from './staff.service';

@Controller('sellers/me/staff')
@UseGuards(ActorGuard)
export class StaffController {
  constructor(@Inject(StaffService) private readonly staff: StaffService) {}

  @Get()
  async list(@CurrentActor() actor: Actor) {
    const staff = await this.staff.list(actor);
    const me = staff.find((s) => s.email === actor.email);
    return { staff, me: me && { name: me.name, role: me.role } };
  }

  @Post()
  add(@CurrentActor() actor: Actor, @Body() body: NewStaffUser) {
    return this.staff.add(actor, body);
  }
}
