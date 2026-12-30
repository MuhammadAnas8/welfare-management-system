import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { audited } from '../../common/audit/audited.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { AuthService } from '../auth/auth.service.js';
import { AuthResponseDto } from '../auth/dto/auth-response.dto.js';
import { BranchesService } from '../branches/branches.service.js';
import { GlobalRole } from '../users/enums/roles.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import { UsersService } from '../users/users.service.js';
import {
  AcceptInviteDto,
  CreateInviteDto,
  InviteDetailsDto,
  InviteLinkDto,
} from './dto/invite.dto.js';

const LINK_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

/** `invite` is null for people who never needed one */
type Invitee = User & { invite: { accepted_at: string | null } | null };

const WITH_INVITE = `*, user_branch_roles!user_branch_roles_user_id_fkey (*),
  invite:user_invites!user_invites_user_id_fkey (accepted_at)`;

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/**
 * Nobody signs up on their own. An admin adds a person and sends them a link,
 * which lets them choose a password once.
 */
@Injectable()
export class InvitesService {
  private readonly logger = new Logger(InvitesService.name);

  constructor(
    private readonly supabase: SupabaseService,
    private readonly permissionService: PermissionService,
    private readonly usersService: UsersService,
    private readonly branchesService: BranchesService,
    private readonly authService: AuthService,
  ) {}

  async create(
    dto: CreateInviteDto,
    currentUser: User,
  ): Promise<InviteLinkDto> {
    const { branch_id, branch_role } = dto;
    const email = dto.email.toLowerCase();

    if (branch_id && branch_role) {
      if (
        !this.usersService.canAssignRole(currentUser, branch_id, branch_role)
      ) {
        throw new ForbiddenException('You cannot assign this role');
      }
      await this.branchesService.checkActive(branch_id);
    } else if (!this.permissionService.isGlobalAdmin(currentUser)) {
      throw new ForbiddenException(
        'Only Head Office admins can add Head Office admins',
      );
    }

    const existing = await this.findInvitee('email', email);
    if (existing) return this.addExisting(existing, dto, currentUser);

    const userId = await this.createAccount(email, dto.full_name);
    try {
      // Supabase may have added the row already, with less in it
      await this.supabase.query(
        this.supabase.service
          .from('users')
          .upsert({
            id: userId,
            email,
            full_name: dto.full_name,
            global_role: branch_id ? GlobalRole.VIEWER : GlobalRole.ADMIN,
          })
          .setHeader(...audited(currentUser, 'users', 'INVITE')),
      );
      const { token, values } = this.createLink(currentUser);
      await this.supabase.query(
        this.supabase.service
          .from('user_invites')
          .insert({ ...values, user_id: userId }),
      );
      if (branch_id && branch_role) {
        await this.usersService.assignOrUpdateBranchRole(
          { user_id: userId, branch_id, branch_role },
          currentUser,
        );
      }
      return { token };
    } catch (error) {
      // Without this, the next try would find an account nobody can open
      await this.removeAccount(userId);
      throw error;
    }
  }

  /** For a lost or expired link. The one before stops working. */
  async renewLink(userId: string, currentUser: User): Promise<InviteLinkDto> {
    const invitee = await this.findInvitee('id', userId);

    if (!invitee?.invite || invitee.invite.accepted_at) {
      throw new BadRequestException('They have already joined');
    }
    if (!invitee.is_active) {
      throw new BadRequestException('This account is deactivated');
    }
    if (!this.canSendLink(invitee, currentUser)) {
      throw new ForbiddenException('You cannot invite this person');
    }

    const { token, values } = this.createLink(currentUser);
    const renewed = await this.supabase.query<unknown[]>(
      this.supabase.service
        .from('user_invites')
        .update(values)
        .eq('user_id', userId)
        // They may have joined a moment ago
        .is('accepted_at', null)
        .select('id'),
    );
    if (renewed.length === 0) {
      throw new BadRequestException('They have already joined');
    }
    return { token };
  }

  async check(token: string): Promise<InviteDetailsDto> {
    const { user } = await this.findOpenInvite(token);
    return { full_name: user.full_name, email: user.email };
  }

  async accept({ token, password }: AcceptInviteDto): Promise<AuthResponseDto> {
    const { user, user_id } = await this.findOpenInvite(token);
    const setAccepted = (accepted_at: Date | null) =>
      this.supabase.service
        .from('user_invites')
        .update({ accepted_at })
        .eq('token_hash', hash(token));

    // Only one of two people with the same link gets past this
    const claimed = await this.supabase.query<unknown[]>(
      setAccepted(new Date()).is('accepted_at', null).select('id'),
    );
    if (claimed.length === 0) this.refuseLink();

    const { error } = await this.supabase.service.auth.admin.updateUserById(
      user_id,
      { password },
    );
    if (error) {
      await this.supabase.query(setAccepted(null));
      if (error.code === 'weak_password') {
        throw new BadRequestException(error.message);
      }
      this.logger.error(`Could not set a password: ${error.message}`);
      throw new InternalServerErrorException('Could not save the password');
    }
    return this.authService.login({ email: user.email, password });
  }

  private refuseLink(): never {
    throw new BadRequestException(
      'This link was already used or is too old. Ask for a new one.',
    );
  }

  private async findOpenInvite(token: string) {
    const invite = await this.supabase.query<{
      user_id: string;
      user: { full_name: string | null; email: string; is_active: boolean };
    } | null>(
      this.supabase.service
        .from('user_invites')
        .select(
          'user_id, user:users!user_invites_user_id_fkey (full_name, email, is_active)',
        )
        .eq('token_hash', hash(token))
        .is('accepted_at', null)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle(),
    );
    if (!invite?.user.is_active) this.refuseLink();
    return invite;
  }

  private findInvitee(column: 'id' | 'email', value: string) {
    return this.supabase.query<Invitee | null>(
      this.supabase.service
        .from('users')
        .select(WITH_INVITE)
        .eq(column, value)
        .maybeSingle(),
    );
  }

  /** Someone who joined before only gets the branch, and needs no link */
  private async addExisting(
    invitee: Invitee,
    { branch_id, branch_role }: CreateInviteDto,
    currentUser: User,
  ): Promise<InviteLinkDto> {
    if (!branch_id || !branch_role) {
      throw new ConflictException(
        'They are already in the list. Change their account role there.',
      );
    }
    await this.usersService.assignOrUpdateBranchRole(
      { email: invitee.email, branch_id, branch_role },
      currentUser,
    );

    const isWaiting = !!invitee.invite && !invitee.invite.accepted_at;
    return isWaiting && this.canSendLink(invitee, currentUser)
      ? this.renewLink(invitee.id, currentUser)
      : { token: null };
  }

  /**
   * Whoever holds the link can sign in as this person. So it takes the right to
   * give everything the person can do.
   */
  private canSendLink(invitee: Invitee, currentUser: User): boolean {
    if (invitee.global_role === GlobalRole.SUPER_ADMIN) {
      return currentUser.global_role === GlobalRole.SUPER_ADMIN;
    }
    if (this.permissionService.isGlobalAdmin(currentUser)) return true;

    return (
      invitee.global_role === GlobalRole.VIEWER &&
      (invitee.user_branch_roles ?? []).every(({ branch_id, branch_role }) =>
        this.usersService.canAssignRole(currentUser, branch_id, branch_role),
      )
    );
  }

  private createLink(currentUser: User) {
    const token = randomBytes(32).toString('base64url');
    return {
      token,
      values: {
        token_hash: hash(token),
        expires_at: new Date(Date.now() + LINK_LIFETIME_MS),
        created_by: currentUser.id,
      },
    };
  }

  private async createAccount(email: string, name: string): Promise<string> {
    const { data, error } = await this.supabase.service.auth.admin.createUser({
      email,
      // The admin vouches for it, and no email is sent
      email_confirm: true,
      user_metadata: { name },
    });

    if (error) {
      if (error.code === 'email_exists') {
        throw new ConflictException('An account already uses this email');
      }
      this.logger.error(`Could not create an account: ${error.message}`);
      throw new InternalServerErrorException('Could not create the account');
    }
    return data.user.id;
  }

  private async removeAccount(id: string) {
    const db = this.supabase.service;
    await db.from('user_branch_roles').delete().eq('user_id', id);
    await db.from('users').delete().eq('id', id);
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) {
      this.logger.error(`Unfinished account ${id} stays: ${error.message}`);
    }
  }
}
