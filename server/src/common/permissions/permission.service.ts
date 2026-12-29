import { Injectable, ForbiddenException } from '@nestjs/common';
import { User } from '../../modules/users/interfaces/user.interface.js';
import {
  GlobalRole,
  BranchRole,
} from '../../modules/users/enums/roles.enum.js';
import { UpdateUserDto } from '../../modules/users/dto/update-user.dto.js';

@Injectable()
export class PermissionService {
  /**
   * Check if user is a Super Admin or Admin (Global level)
   */
  isGlobalAdmin(user: User): boolean {
    return [GlobalRole.SUPER_ADMIN, GlobalRole.ADMIN].includes(
      user.global_role,
    );
  }

  /**
   * Check if user has a specific global role
   */
  hasGlobalRole(user: User, roles: GlobalRole[]): boolean {
    if (user.global_role === GlobalRole.SUPER_ADMIN) return true;
    return roles.includes(user.global_role);
  }

  /**
   * Check if user has access to a specific branch with required roles
   */
  hasBranchPermission(
    user: User,
    branchId: string,
    allowedRoles?: BranchRole[],
  ): boolean {
    if (this.isGlobalAdmin(user)) return true;

    const branchRole = user.user_branch_roles?.find(
      (r) => r.branch_id === branchId,
    );

    if (!branchRole) return false;

    if (allowedRoles && allowedRoles.length > 0) {
      return allowedRoles.includes(branchRole.branch_role);
    }

    return true;
  }

  /**
   * Get all branch IDs where the user has a specific role
   */
  getAuthorizedBranches(user: User, role?: BranchRole): string[] {
    if (this.isGlobalAdmin(user)) return [];

    return (user.user_branch_roles || [])
      .filter((r) => !role || r.branch_role === role)
      .map((r) => r.branch_id);
  }

  /**
   * Helper to apply visibility filters to a query based on user permissions
   */
  applyVisibilityFilter(
    query: any,
    user: User,
    branchId?: string,
    branchColumn = 'branch_id',
  ) {
    if (branchId) {
      this.checkBranchAccess(user, branchId);
      return query.eq(branchColumn, branchId);
    }

    if (!this.isGlobalAdmin(user)) {
      const authorizedBranches = this.getAuthorizedBranches(user);
      return query.in(branchColumn, authorizedBranches);
    }

    return query;
  }

  /**
   * Enforce branch access (throws ForbiddenException)
   */
  checkBranchAccess(user: User, branchId: string, allowedRoles?: BranchRole[]) {
    if (!this.hasBranchPermission(user, branchId, allowedRoles)) {
      throw new ForbiddenException(
        `You do not have permission to access branch: ${branchId}`,
      );
    }
  }

  /** Like checkBranchAccess, where no branch means Head Office */
  checkHolderAccess(
    user: User,
    branchId: string | null | undefined,
    allowedRoles?: BranchRole[],
  ) {
    if (branchId) {
      this.checkBranchAccess(user, branchId, allowedRoles);
    } else if (!this.isGlobalAdmin(user)) {
      throw new ForbiddenException(
        'Only Head Office admins can do this for Head Office',
      );
    }
  }

  /**
   * Whether the user can say that money arrived. Head Office admins can act for a
   * branch in everything else, but only the branch knows what it really got.
   */
  canConfirmMoney(user: User, branchId: string | null): boolean {
    if (!branchId) return this.isGlobalAdmin(user);
    return this.getAdminBranches(user).includes(branchId);
  }

  /** Branches the user was made an admin of, also for Head Office admins */
  getAdminBranches(user: User): string[] {
    return (user.user_branch_roles || [])
      .filter((r) => r.branch_role === BranchRole.ADMIN)
      .map((r) => r.branch_id);
  }

  /**
   * Calculate a flat permissions object for frontend usage
   */
  getPermissions(user: User) {
    const isGlobalAdmin = this.isGlobalAdmin(user);
    const isGlobalEditor = user.global_role === GlobalRole.EDITOR;
    
    const hasBranchAdmin = (user.user_branch_roles || []).some(
      (r) => r.branch_role === BranchRole.ADMIN,
    );
    const hasBranchEditor = (user.user_branch_roles || []).some(
      (r) => r.branch_role === BranchRole.EDITOR,
    );

    return {
      // User Management: HO Admins or Branch Admins
      can_manage_users: isGlobalAdmin || hasBranchAdmin,
      
      // Branch Management: HO Admins only
      can_manage_branches: isGlobalAdmin,
      
      // Expenses: HO Admins (HO funds) or Branch Admins (Local funds)
      can_approve_expenses: isGlobalAdmin || hasBranchAdmin,
      
      // Visibility: HO roles see everything
      can_view_all_branches: isGlobalAdmin || isGlobalEditor,
      
      // Reports: HO Admins or Branch Admins
      can_generate_reports: isGlobalAdmin || hasBranchAdmin,
      
      // Financial Integrity: HO Admins or Branch Admins can void
      can_void_records: isGlobalAdmin || hasBranchAdmin,

      // Transactional: Admins and Editors (HO or Branch)
      can_create_records: isGlobalAdmin || hasBranchAdmin || hasBranchEditor,
    };
  }

  /**
   * Specialized check for User updates
   */
  canUpdateUser(
    currentUser: User,
    target: { id: string; global_role: string },
    dto: UpdateUserDto,
  ): boolean {
    const changesAccess =
      dto.global_role !== undefined || dto.is_active !== undefined;

    // Nobody changes their own access, so nobody can lock themselves out
    if (currentUser.id === target.id) return !changesAccess;
    if (!this.isGlobalAdmin(currentUser)) return false;

    const involvesSuperAdmin =
      target.global_role === String(GlobalRole.SUPER_ADMIN) ||
      dto.global_role === GlobalRole.SUPER_ADMIN;
    return (
      !involvesSuperAdmin || currentUser.global_role === GlobalRole.SUPER_ADMIN
    );
  }
}
