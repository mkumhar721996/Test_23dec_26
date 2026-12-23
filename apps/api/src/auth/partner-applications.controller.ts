import { Body, Controller, HttpCode, Inject, Param, Post, Req, UseGuards } from '@nestjs/common';
import { PartnerApplicationService } from './partner-application.service';
import { Roles, RolesGuard } from './roles.guard';
import { SessionGuard, type AuthContext } from './session.guard';

@Controller('partner-applications')
export class PartnerApplicationsController {
  constructor(@Inject(PartnerApplicationService) private readonly applications: PartnerApplicationService) {}

  @Post()
  apply(@Body() body: any) {
    return this.applications.apply({ fullName: body?.fullName, email: body?.email, password: body?.password });
  }

  @Post(':id/approve')
  @HttpCode(204)
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('admin')
  async approve(@Param('id') id: string, @Req() req: { auth: AuthContext }): Promise<void> {
    await this.applications.approve(id, req.auth.accountId);
  }
}
