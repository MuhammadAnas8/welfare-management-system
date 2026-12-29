import { useAuthStore } from "@/lib/auth/auth.store";
import { UserPermissions } from "@/lib/auth/auth.types";
import type { BranchRole } from "@/types/api/users.types";

export function usePermissions() {
  const user = useAuthStore((state) => state.user);
  
  const permissions: UserPermissions = user?.permissions ?? {
    can_manage_users: false,
    can_manage_branches: false,
    can_approve_expenses: false,
    can_view_all_branches: false,
    can_generate_reports: false,
    can_void_records: false,
    can_create_records: false,
  };

  /**
   * Check if user has a specific permission
   */
  const can = (permission: keyof UserPermissions): boolean => {
    return permissions[permission] === true;
  };

  /**
   * Check if user has ANY of the provided permissions
   */
  const any = (requiredPermissions: (keyof UserPermissions)[]): boolean => {
    return requiredPermissions.some((p) => permissions[p] === true);
  };

  /**
   * Check if user has ALL of the provided permissions
   */
  const all = (requiredPermissions: (keyof UserPermissions)[]): boolean => {
    return requiredPermissions.every((p) => permissions[p] === true);
  };

  /** A null branch is Head Office */
  const hasBranchRole = (
    branchId: string | null,
    roles: BranchRole[]
  ): boolean => {
    // Only Head Office admins can manage branches, and they can act in all of them
    if (permissions.can_manage_branches) return true;

    return !!user?.branches.some(
      (branch) =>
        branch.branch_id === branchId &&
        roles.includes(branch.branch_role as BranchRole)
    );
  };

  /** View a branch's records */
  const canViewBranch = (branchId: string) =>
    hasBranchRole(branchId, ["branch_admin", "branch_editor", "branch_viewer"]);

  /** Add records to a branch */
  const canRecordInBranch = (branchId: string | null) =>
    hasBranchRole(branchId, ["branch_admin", "branch_editor"]);

  /** Edit and void a branch's records, and move its money */
  const canManageBranch = (branchId: string | null) =>
    hasBranchRole(branchId, ["branch_admin"]);

  /**
   * Say that money arrived. Only the receiver can, so Head Office admins can't
   * do it for a branch.
   */
  const canConfirmMoney = (branchId: string | null) =>
    branchId === null
      ? permissions.can_manage_branches
      : !!user?.branches.some(
          (branch) =>
            branch.branch_id === branchId &&
            branch.branch_role === "branch_admin"
        );

  return {
    ...permissions,
    userId: user?.id,
    isSuperAdmin: user?.global_role === "super_admin",
    /** Head Office admins can act in every branch */
    isHeadOffice: permissions.can_manage_branches,
    canViewBranch,
    canRecordInBranch,
    canManageBranch,
    canConfirmMoney,
    can,
    any,
    all,
    isLoading: !user,
  };
}
