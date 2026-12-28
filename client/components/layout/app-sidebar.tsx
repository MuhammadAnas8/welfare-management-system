"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  FileBarChart,
  HandCoins,
  LayoutDashboard,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  LogOut,
  User as UserIcon,
  ChevronsUpDown,
  LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";
import { useAuthStore } from "@/lib/auth/auth.store";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { UserPermissions } from "@/lib/auth/auth.types";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  permission?: keyof UserPermissions;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: "Main",
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        title: "Donations",
        url: "/donations",
        icon: HandCoins,
      },
      {
        title: "Expenses",
        url: "/expenses",
        icon: Receipt,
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

export function AppSidebar() {
  const pathname = usePathname();
  const { can } = usePermissions();
  const { user, logout } = useAuthStore();
  const isMounted = useIsMounted();

  const filteredGroups = navGroups.map(group => ({
    ...group,
    items: group.items.filter(item => !item.permission || can(item.permission))
  })).filter(group => group.items.length > 0);

  if (!isMounted) return null;

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar">
      <SidebarHeader className="h-16 border-b border-sidebar-border/50 p-0">
        <div className="flex h-full items-center gap-3 px-4 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg">
            <Building2 className="size-5" />
          </div>
          <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-bold tracking-tight text-sidebar-foreground">
              SERI WELFARE
            </span>
            <span className="truncate text-[10px] font-medium uppercase tracking-widest text-sidebar-foreground/50">
              Management System
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0 py-4 scrollbar-hide">
        {filteredGroups.map((group) => (
          <SidebarGroup key={group.label} className="group-data-[collapsible=icon]:px-0">
            <SidebarGroupLabel className="px-4 text-[10px] font-bold uppercase tracking-widest text-sidebar-foreground/30 group-data-[collapsible=icon]:hidden">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="px-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
                {group.items.map((item) => {
                  const isActive =
                    pathname === item.url || pathname.startsWith(`${item.url}/`);

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        tooltip={item.title}
                        isActive={isActive}
                        className={cn(
                          "h-10 rounded-lg transition-all duration-200",
                          "group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center",
                          isActive
                            ? "bg-primary/15 text-primary font-semibold shadow-sm"
                            : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                        )}
                      >
                        <Link href={item.url}>
                          <item.icon className={cn("size-5 shrink-0", isActive && "text-primary")} />
                          <span className="text-sm group-data-[collapsible=icon]:hidden">{item.title}</span>
                          {isActive && (
                            <div className="ml-auto size-1.5 rounded-full bg-primary group-data-[collapsible=icon]:hidden" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/50 p-2 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:h-16 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:justify-center">
        <SidebarMenu className="group-data-[collapsible=icon]:px-0">
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="h-12 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:justify-center"
                >
                  <Avatar className="size-8 rounded-lg border border-sidebar-border">
                    <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-bold text-primary">
                      {user?.full_name?.[0] || user?.name?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold text-sidebar-foreground">
                      {user?.full_name || user?.name || 'User'}
                    </span>
                    <span className="truncate text-xs text-sidebar-foreground/50">
                      {user?.global_role?.replace('_', ' ')}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 text-sidebar-foreground/50 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 rounded-lg"
                side="right"
                align="end"
                sideOffset={12}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="size-8 rounded-lg">
                      <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-bold text-primary">
                        {user?.full_name?.[0] || user?.name?.[0] || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{user?.full_name || user?.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {user?.email}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="cursor-pointer">
                    <Settings className="mr-2 size-4" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="cursor-pointer">
                    <UserIcon className="mr-2 size-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => logout()}
                  className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                >
                  <LogOut className="mr-2 size-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
