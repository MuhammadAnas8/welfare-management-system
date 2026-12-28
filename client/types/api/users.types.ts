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

export interface AssignRoleInput {
  user_id: string;
  branch_id: string;
  branch_role: BranchRole;
}
