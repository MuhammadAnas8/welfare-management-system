import {
  ArrowLeftRight,
  Building2,
  Coins,
  Contact,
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
  /** Shows in the bottom tab bar on phones. Keep it to four: "More" is the fifth. */
  isTab?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Main",
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutDashboard,
        isTab: true,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      { title: "Donations", url: "/donations", icon: HandCoins, isTab: true },
      { title: "Donors", url: "/donors", icon: Contact },
      { title: "Expenses", url: "/expenses", icon: Receipt, isTab: true },
      {
        title: "Transfers",
        url: "/transfers",
        icon: ArrowLeftRight,
        isTab: true,
      },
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
      {
        title: "Balances & Rates",
        url: "/funds",
        icon: Coins,
        permission: "can_manage_branches",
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

/** Pages that are only linked from the user menu */
const USER_PAGES: Record<string, string> = {
  "/profile": "Profile",
  "/settings": "Settings",
};

export function getPageTitle(pathname: string) {
  return findNavItem(pathname)?.title ?? USER_PAGES[pathname] ?? "Seri Welfare";
}

export function findNavItem(pathname: string) {
  return NAV_GROUPS.flatMap((group) => group.items).find((item) =>
    isActiveRoute(pathname, item.url)
  );
}
