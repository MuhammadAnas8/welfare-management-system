import { getWhatsAppUrl } from "@/lib/whatsapp";
import type { usePermissions } from "@/hooks/use-permissions";
import type {
  BranchRole,
  GlobalRole,
  User,
  UserAccess,
  UserBranchRole,
} from "@/types/api/users.types";

export const GLOBAL_ROLE_LABELS: Record<GlobalRole, string> = {
  super_admin: "Super admin",
  admin: "Head Office admin",
  editor: "Head Office editor",
  viewer: "Branch user",
};

export const GLOBAL_ROLE_HINTS: Record<GlobalRole, string> = {
  super_admin: "Can do everything, including managing other super admins.",
  admin: "Can work in every branch and manage everyone except super admins.",
  editor: "No longer offered. Works like a branch user.",
  viewer: "Can only work in the branches they are added to.",
};

export const BRANCH_ROLE_LABELS: Record<BranchRole, string> = {
  branch_admin: "Admin",
  branch_editor: "Editor",
  branch_viewer: "Viewer",
};

export const BRANCH_ROLE_HINTS: Record<BranchRole, string> = {
  branch_admin: "Records, approves, moves money and manages people.",
  branch_editor: "Records donations and expenses. An admin approves expenses.",
  branch_viewer: "Can look, but not change anything.",
};

export const USER_ACCESS_LABELS: Record<UserAccess, string> = {
  none: "No access",
  inactive: "Inactive",
};

/** Head Office admins can work in every branch without being added to it */
export const worksEverywhere = (user: User) =>
  user.global_role === "super_admin" || user.global_role === "admin";

/** What the user can open, in a few words. null when that is nothing. */
export function getAccessSummary(user: User): string | null {
  if (user.global_role !== "viewer")
    return GLOBAL_ROLE_LABELS[user.global_role];

  const [first, ...others] = user.branches;
  if (!first) return null;
  if (others.length > 0) return `${user.branches.length} branches`;
  return `${first.branch_name} · ${BRANCH_ROLE_LABELS[first.branch_role]}`;
}

type Permissions = ReturnType<typeof usePermissions>;

/** What the signed-in user can do with someone. Mirrors the server's rules. */
export function getUserActions(
  user: User,
  { isHeadOffice, isSuperAdmin, userId }: Permissions
) {
  const isSelf = user.id === userId;
  const canEdit =
    isHeadOffice &&
    (isSelf || isSuperAdmin || user.global_role !== "super_admin");

  return {
    canEdit,
    /** Change the account role, deactivate and reactivate */
    canChangeAccess: canEdit && !isSelf,
    canAddToBranch: user.is_active && !worksEverywhere(user),
    /** Whoever can manage them can send the link. The server has the last word. */
    canSendLink:
      user.is_active &&
      !user.has_joined &&
      (canEdit || (!isHeadOffice && user.global_role === "viewer")),
  };
}

export function canChangeBranchRole(
  user: User,
  { branch_id, branch_role }: UserBranchRole,
  { isHeadOffice, canManageBranch }: Permissions
) {
  return (
    user.is_active &&
    (isHeadOffice ||
      (canManageBranch(branch_id) && branch_role !== "branch_admin"))
  );
}

/** Account roles the signed-in user can give. The current one is always included. */
export function getGlobalRoleOptions(
  user: User,
  { isSuperAdmin }: Permissions
) {
  const roles: GlobalRole[] = ["viewer", "admin"];
  if (isSuperAdmin) roles.push("super_admin");
  if (!roles.includes(user.global_role)) roles.push(user.global_role);

  return roles.map((role) => ({
    value: role,
    label: GLOBAL_ROLE_LABELS[role],
  }));
}

/** Only Head Office can choose a branch's admins */
export function getBranchRoleOptions({ isHeadOffice }: Permissions) {
  const roles: BranchRole[] = ["branch_editor", "branch_viewer"];
  if (isHeadOffice) roles.push("branch_admin");

  return roles.map((role) => ({
    value: role,
    label: BRANCH_ROLE_LABELS[role],
  }));
}

export const getInviteUrl = (token: string) =>
  `${window.location.origin}/invite#${token}`;

export const getInviteWhatsAppUrl = (name: string, url: string) =>
  getWhatsAppUrl(
    `Assalam o Alaikum ${name}. Open this link to choose your password for Seri Welfare. It works once, for 7 days:\n${url}`
  );
