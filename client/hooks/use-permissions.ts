import { useAuthStore } from "@/lib/auth/auth.store";
import { UserPermissions } from "@/lib/auth/auth.types";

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

  return {
    ...permissions,
    can,
    any,
    all,
    isLoading: !user,
  };
}
