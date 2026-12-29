import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { AssignUserRoleDto } from './dto/assign-role.dto.js';
import { User, UserBranchRole } from './interfaces/user.interface.js';
import { GlobalRole, BranchRole } from './enums/roles.enum.js';
import { AuditService } from '../../common/audit/audit.service.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { BranchesService } from '../branches/branches.service.js';
import { UserAccess, UserFilterDto } from './dto/user-filter.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';

const ROLES = 'user_branch_roles!user_branch_roles_user_id_fkey';
const WITH_ROLES = `*, ${ROLES} (*, branches (name))`;

@Injectable()
export class UsersService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auditService: AuditService,
    private readonly permissionService: PermissionService,
    private readonly branchesService: BranchesService,
  ) {}

  /** `visibleBranches` hides the user's roles in other branches */
  private mapUser(u: any, visibleBranches?: string[]): UserResponseDto {
    return {
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      global_role: u.global_role,
      is_active: u.is_active,
      created_at: u.created_at,
      branches: (u.user_branch_roles || [])
        .filter(
          (ubr: any) =>
            !visibleBranches || visibleBranches.includes(ubr.branch_id),
        )
        .map((ubr: any) => ({
          id: ubr.id,
          branch_id: ubr.branch_id,
          branch_name: ubr.branches?.name,
          branch_role: ubr.branch_role,
          assigned_at: ubr.assigned_at,
        })),
    };
  }

  /** The branches whose people the user may see. undefined means all. */
  private getManagedBranches(user: User): string[] | undefined {
    return this.permissionService.isGlobalAdmin(user)
      ? undefined
      : this.permissionService.getAuthorizedBranches(user, BranchRole.ADMIN);
  }

  private canAssignRole(
    currentUser: User,
    branchId: string,
    role: BranchRole,
  ): boolean {
    if (
      [GlobalRole.SUPER_ADMIN, GlobalRole.ADMIN].includes(
        currentUser.global_role,
      )
    ) {
      return true;
    }

    const branchAssignment = currentUser.user_branch_roles?.find(
      (r) => r.branch_id === branchId,
    );

    if (!branchAssignment) return false;
    if (branchAssignment.branch_role !== BranchRole.ADMIN) return false;
    if (role === BranchRole.ADMIN) return false;

    return true;
  }

  async findAll(filter: UserFilterDto, currentUser: User) {
    if (filter.branch_id) {
      this.permissionService.checkBranchAccess(currentUser, filter.branch_id, [
        BranchRole.ADMIN,
      ]);
    }
    const managed = this.getManagedBranches(currentUser);
    const branchIds = filter.branch_id ? [filter.branch_id] : managed;

    // `membership` only filters, so a user's roles in other branches still load
    let query: any = this.supabase.service
      .from('users')
      .select(
        branchIds
          ? `${WITH_ROLES}, membership:${ROLES}!inner (branch_id)`
          : WITH_ROLES,
        { count: 'exact' },
      );
    if (branchIds) query = query.in('membership.branch_id', branchIds);

    if (filter.access === UserAccess.INACTIVE) {
      query = query.eq('is_active', false);
    } else if (filter.access === UserAccess.NONE) {
      query = query
        .eq('is_active', true)
        .not('global_role', 'in', '(super_admin,admin)')
        .is('user_branch_roles', null);
    }

    // The value is quoted, so only these characters could change the filter
    const search = filter.search?.replace(/["\\%*]/g, '').trim();
    if (search) {
      query = query.or(
        `full_name.ilike."%${search}%",email.ilike."%${search}%"`,
      );
    }

    const result = await this.supabase.paginate<any>(
      query.order('created_at', { ascending: false }).order('id'),
      filter,
    );

    return {
      ...result,
      data: result.data.map((u) => this.mapUser(u, managed)),
    };
  }

  async findOne(
    id: string,
    visibleBranches?: string[],
  ): Promise<UserResponseDto> {
    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('users')
        .select(WITH_ROLES)
        .eq('id', id)
        .single(),
      'User not found',
    );
    return this.mapUser(data, visibleBranches);
  }

  async update(
    id: string,
    updateDto: UpdateUserDto,
    currentUser: User,
  ): Promise<UserResponseDto> {
    const oldData = await this.findOne(id);

    if (
      !this.permissionService.canUpdateUser(currentUser, oldData, updateDto)
    ) {
      throw new ForbiddenException(
        'You do not have permission to update this user or these specific fields',
      );
    }

    await this.supabase.single(
      this.supabase.service
        .from('users')
        .update(updateDto)
        .eq('id', id)
        .select()
        .single(),
    );

    await this.auditService.log(
      currentUser,
      'UPDATE_PROFILE',
      'users',
      id,
      updateDto,
      oldData,
    );

    return this.findOne(id);
  }

  async removeBranchRole(roleId: string, currentUser: User) {
    const existingRole = await this.supabase.single<UserBranchRole>(
      this.supabase.service
        .from('user_branch_roles')
        .select('*')
        .eq('id', roleId)
        .single(),
    );

    if (
      !this.canAssignRole(
        currentUser,
        existingRole.branch_id,
        existingRole.branch_role,
      )
    ) {
      throw new ForbiddenException('You cannot remove this role');
    }

    await this.supabase.query(
      this.supabase.service.from('user_branch_roles').delete().eq('id', roleId),
    );

    await this.auditService.log(
      currentUser,
      'REMOVE_ROLE',
      'user_branch_roles',
      roleId,
      null,
      existingRole,
    );

    return { success: true };
  }

  /** By id for a user the admin already sees, or by email for anyone else */
  private async findAssignee({ user_id, email }: AssignUserRoleDto) {
    const query = this.supabase.service.from('users').select('id, is_active');
    const user = await this.supabase.query<{
      id: string;
      is_active: boolean;
    } | null>(
      (user_id
        ? query.eq('id', user_id)
        : // Accounts store emails in lower case
          query.eq('email', email!.toLowerCase())
      ).maybeSingle(),
    );

    if (!user) {
      throw new NotFoundException(
        user_id
          ? 'User not found'
          : 'No account uses this email. Ask them to sign up first.',
      );
    }
    if (user.is_active === false) {
      throw new BadRequestException('This account is deactivated');
    }
    return user;
  }

  async assignOrUpdateBranchRole(dto: AssignUserRoleDto, currentUser: User) {
    const { branch_id, branch_role } = dto;

    if (dto.user_id && dto.email) {
      throw new BadRequestException('Send either a user or an email, not both');
    }
    if (!this.canAssignRole(currentUser, branch_id, branch_role)) {
      throw new ForbiddenException('You cannot assign this role');
    }
    await this.branchesService.checkActive(branch_id);
    const { id: user_id } = await this.findAssignee(dto);

    const currentRole = await this.supabase.query<UserBranchRole | null>(
      this.supabase.service
        .from('user_branch_roles')
        .select('*')
        .eq('user_id', user_id)
        .eq('branch_id', branch_id)
        .maybeSingle(),
    );

    // Adding someone must not silently change the role they have
    if (currentRole && dto.email) {
      throw new BadRequestException(
        'They are already in this branch. Change their role from the list.',
      );
    }

    // The upsert below overwrites any existing role, so the caller must also be
    // allowed to manage that one (a branch admin can't demote another admin)
    if (
      currentRole &&
      !this.canAssignRole(currentUser, branch_id, currentRole.branch_role)
    ) {
      throw new ForbiddenException("You cannot change this user's role");
    }

    const data = await this.supabase.single<UserBranchRole>(
      this.supabase.service
        .from('user_branch_roles')
        .upsert(
          {
            user_id,
            branch_id,
            branch_role,
            assigned_at: new Date(),
            assigned_by: currentUser.id,
          },
          { onConflict: 'user_id,branch_id' },
        )
        .select()
        .single(),
    );

    await this.auditService.log(
      currentUser,
      'ASSIGN_ROLE',
      'user_branch_roles',
      data.id,
      { branch_id, branch_role, target_user_id: user_id },
      currentRole,
    );

    return {
      message: 'Role assigned successfully',
      data: await this.findOne(user_id, this.getManagedBranches(currentUser)),
    };
  }
}
