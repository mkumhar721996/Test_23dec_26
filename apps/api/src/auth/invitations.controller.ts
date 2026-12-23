import { Body, Controller, Get, HttpCode, Inject, Param, Post, Req, UseGuards } from '@nestjs/common';
import { InvitationService } from './invitation.service';
import { Roles, RolesGuard } from './roles.guard';
import { SessionGuard, type AuthContext } from './session.guard';

@Controller('invitations')
export class InvitationsController {
  constructor(@Inject(InvitationService) private readonly invitations: InvitationService) {}

  @Post()
  @HttpCode(202)
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('admin')
  invite(@Body() body: any, @Req() req: { auth: AuthContext }) {
    return this.invitations.invite({ email: body?.email, role: body?.role, invitedBy: req.auth.accountId });
  }

  @Get(':token')
  inspect(@Param('token') token: string) {
    return this.invitations.inspect(token);
  }

  @Post(':token/accept')
  @HttpCode(204)
  async accept(@Param('token') token: string, @Body() body: any): Promise<void> {
    await this.invitations.accept(token, body?.password);
  }
}
