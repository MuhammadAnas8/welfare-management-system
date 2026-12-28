export type UserPermissions = {
  can_manage_users: boolean;
  can_manage_branches: boolean;
  can_approve_expenses: boolean;
  can_view_all_branches: boolean;
  can_generate_reports: boolean;
  can_void_records: boolean;
  can_create_records: boolean;
};

export type UserProfile = {
  id: string;
  email: string;
  name?: string;
  full_name?: string | null;
  global_role: string;
  branches: Array<{
    id: string;
    branch_id: string;
    branch_name?: string;
    branch_role: string;
    assigned_at: string;
  }>;
  permissions: UserPermissions;
};

export interface LoginDto {
  email: string;
  password: string;
}

export interface SignupDto {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse extends UserProfile {
  message?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
}
