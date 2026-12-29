import type { PaginationParams } from "@/lib/api/response";

export type GlobalRole = "super_admin" | "admin" | "editor" | "viewer";
export type BranchRole = "branch_admin" | "branch_editor" | "branch_viewer";

export interface UserBranchRole {
  id: string;
  branch_id: string;
  branch_name?: string;
  branch_role: BranchRole;
  assigned_at: string;
}

export interface User {
  id: string;
  full_name: string | null;
  email: string;
  global_role: GlobalRole;
  is_active: boolean;
  created_at: string;
  branches: UserBranchRole[];
}

export interface UpdateUserInput {
  full_name?: string;
  /** Admins only */
  is_active?: boolean;
  /** Admins only */
  global_role?: GlobalRole;
}

/** none: active, but with no branch and no Head Office role */
export type UserAccess = "none" | "inactive";

export interface UserListParams extends PaginationParams {
  branch_id?: string;
  /** Part of a name or email */
  search?: string;
  access?: UserAccess;
}

export type AssignRoleInput = {
  branch_id: string;
  branch_role: BranchRole;
} & (
  | { user_id: string; email?: never }
  /** Adds someone who is not in the branch yet */
  | { email: string; user_id?: never }
);
