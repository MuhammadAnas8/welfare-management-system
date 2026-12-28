import {
  Building2,
  FileBarChart,
  HandCoins,
  LayoutDashboard,
  Receipt,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { UserPermissions } from "@/lib/auth/auth.types";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  /** Hides the link and blocks the page for users without it */
  permission?: keyof UserPermissions;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Main",
    items: [{ title: "Dashboard", url: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Operations",
    items: [
      { title: "Donations", url: "/donations", icon: HandCoins },
      { title: "Expenses", url: "/expenses", icon: Receipt },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        title: "Branches",
        url: "/branches",
        icon: Building2,
        permission: "can_manage_branches",
      },
      {
        title: "Users",
        url: "/users",
        icon: Users,
        permission: "can_manage_users",
      },
    ],
  },
  {
    label: "Analytics",
    items: [
      {
        title: "Reports",
        url: "/reports",
        icon: FileBarChart,
        permission: "can_generate_reports",
      },
      {
        title: "Audit Logs",
        url: "/audit",
        icon: ShieldCheck,
        permission: "can_manage_branches",
      },
    ],
  },
];

export function isActiveRoute(pathname: string, url: string) {
  return pathname === url || pathname.startsWith(`${url}/`);
}

export function findNavItem(pathname: string) {
  return NAV_GROUPS.flatMap((group) => group.items).find((item) =>
    isActiveRoute(pathname, item.url)
  );
}
