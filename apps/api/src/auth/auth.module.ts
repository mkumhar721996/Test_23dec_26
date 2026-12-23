import { Module } from '@nestjs/common';
import { Auth0IdentityProvider } from './auth0-identity-provider';
import { AuthController } from './auth.controller';
import { CLOCK, IDENTITY_PROVIDER, TOKEN_VERIFIER } from './auth.constants';
import { SystemClock } from './clock';
import { InvitationService } from './invitation.service';
import { InvitationsController } from './invitations.controller';
import { PartnerApplicationService } from './partner-application.service';
import { PartnerApplicationsController } from './partner-applications.controller';
import { PasswordResetService } from './password-reset.service';
import { RateLimitGuard } from './rate-limit.guard';
import { RolesGuard } from './roles.guard';
import { SessionGuard } from './session.guard';
import { SessionService } from './session.service';
import { SignInService } from './sign-in.service';
import { SignUpService } from './sign-up.service';
import { Auth0TokenVerifier } from './token-verifier';

@Module({
  controllers: [AuthController, InvitationsController, PartnerApplicationsController],
  providers: [
    { provide: CLOCK, useClass: SystemClock },
    { provide: IDENTITY_PROVIDER, useClass: Auth0IdentityProvider },
    { provide: TOKEN_VERIFIER, useClass: Auth0TokenVerifier },
    SignUpService,
    SignInService,
    SessionService,
    PasswordResetService,
    InvitationService,
    PartnerApplicationService,
    SessionGuard,
    RolesGuard,
    RateLimitGuard,
  ],
})
export class AuthModule {}
