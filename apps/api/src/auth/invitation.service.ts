import { Inject, Injectable } from '@nestjs/common';
import type { UnitOfWork } from '../db/database.module';
import { CLOCK, IDENTITY_PROVIDER, INVITATION_TTL_MS, UNIT_OF_WORK } from './auth.constants';
import { authError } from './auth.errors';
import type { Clock } from './clock';
import { hashToken, newLinkToken, requireEmail, requirePassword } from './credentials';
import type { IdentityProvider } from './identity-provider';
import type { LinkState } from './password-reset.service';
import type { InvitationRecord } from './tokens.repository';

const INVITED_ROLES = ['warehouse_staff', 'admin'];

export interface InvitationView {
  state: LinkState;
  email?: string;
  role?: InvitationRecord['role'];
  invitedBy?: string | null;
  expiresAt?: string;
}

@Injectable()
export class InvitationService {
  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(IDENTITY_PROVIDER) private readonly idp: IdentityProvider,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async invite(input: { email: string; role: InvitationRecord['role']; invitedBy: string | null }): Promise<{ expiresAt: string }> {
    if (!INVITED_ROLES.includes(input.role)) {
      throw authError(400, 'ROLE_NOT_INVITABLE', 'Only warehouse staff and admins are invited.');
    }
    const email = requireEmail(input.email);
    if (await this.uow.repos.accounts.findByEmail(email)) {
      throw authError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }
    const { token, hash } = newLinkToken();
    const createdAt = new Date(this.clock.now());
    const expiresAt = new Date(createdAt.getTime() + INVITATION_TTL_MS);
    await this.uow.run(async (r) => {
      await r.tokens.createInvitation(hash, { email, role: input.role, invitedBy: input.invitedBy, createdAt, expiresAt });
      await r.outbox.enqueue({ toEmail: email, template: 'invitation', payload: { token, role: input.role } });
    });
    return { expiresAt: expiresAt.toISOString() };
  }

  async inspect(token: string): Promise<InvitationView> {
    const invitation = await this.uow.repos.tokens.findInvitation(hashToken(token));
    if (!invitation) return { state: 'expired' };
    const state = this.stateOf(invitation);
    const inviter = invitation.invitedBy ? await this.uow.repos.accounts.findById(invitation.invitedBy) : undefined;
    return {
      state,
      email: invitation.email,
      role: invitation.role,
      invitedBy: inviter?.email ?? null,
      expiresAt: invitation.expiresAt.toISOString(),
    };
  }

  /** One transaction: claim, Auth0 user, account rows. Any failure rolls the claim back. */
  async accept(token: string, password: string): Promise<void> {
    requirePassword(password);
    const hash = hashToken(token);
    const now = new Date(this.clock.now());
    await this.uow.run(async (r) => {
      const claimed = await r.tokens.claimInvitation(hash, now);
      if (!claimed) {
        const invitation = await r.tokens.findInvitation(hash);
        if (invitation?.usedAt) {
          throw authError(409, 'INVITATION_USED', 'This invitation was already used. Sign in with your original email and password.');
        }
        throw authError(410, 'INVITATION_EXPIRED', 'This invitation has expired. Ask an admin to send you a new one.');
      }
      const { sub } = await this.idp.createUser(claimed.email, password);
      const account = await r.accounts.create({ email: claimed.email, auth0Sub: sub, roles: [claimed.role] });
      await r.tokens.linkInvitationAccount(hash, account.id);
    });
  }

  private stateOf(invitation: InvitationRecord): LinkState {
    if (invitation.usedAt) return 'used';
    return this.clock.now() > invitation.expiresAt.getTime() ? 'expired' : 'valid';
  }
}
