import { Body, Controller, Get, HttpCode, Inject, Param, Post, Req, UseGuards } from '@nestjs/common';
import { areaForRoles } from './auth.constants';
import { PasswordResetService } from './password-reset.service';
import { RateLimitGuard } from './rate-limit.guard';
import { SessionGuard, type AuthContext } from './session.guard';
import { SessionService } from './session.service';
import { SignInService } from './sign-in.service';
import { SignUpService } from './sign-up.service';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(SignUpService) private readonly signUp: SignUpService,
    @Inject(SignInService) private readonly signIn: SignInService,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(PasswordResetService) private readonly resets: PasswordResetService,
  ) {}

  @Post('sign-up')
  @UseGuards(RateLimitGuard)
  create(@Body() body: any) {
    return this.signUp.signUp({ email: body?.email, password: body?.password, accountType: body?.accountType });
  }

  @Post('sign-in')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  login(@Body() body: any) {
    return this.signIn.signIn({ email: body?.email, password: body?.password });
  }

  @Post('sign-out')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async logout(@Req() req: { auth: AuthContext }): Promise<void> {
    await this.sessions.revoke(req.auth.jti);
  }

  /** The contract role-based access builds on; the guard has already bumped last activity. */
  @Get('session')
  @UseGuards(SessionGuard)
  session(@Req() req: { auth: AuthContext }) {
    return this.view(req.auth);
  }

  @Post('session/touch')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  touch(@Req() req: { auth: AuthContext }) {
    return this.view(req.auth);
  }

  @Post('password-reset/request')
  @HttpCode(202)
  @UseGuards(RateLimitGuard)
  async requestReset(@Body() body: any): Promise<void> {
    await this.resets.request(body?.email);
  }

  @Get('password-reset/:token')
  async inspectReset(@Param('token') token: string) {
    return { state: await this.resets.inspect(token) };
  }

  @Post('password-reset/confirm')
  @HttpCode(204)
  async confirmReset(@Body() body: any): Promise<void> {
    await this.resets.confirm(String(body?.token ?? ''), body?.password);
  }

  private view(auth: AuthContext) {
    return {
      accountId: auth.accountId,
      email: auth.email,
      roles: auth.roles,
      area: areaForRoles(auth.roles),
      lastActivityAt: auth.lastActivityAt.toISOString(),
    };
  }
}
