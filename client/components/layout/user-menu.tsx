"use client";

import Link from "next/link";
import { ChevronsUpDown, LogOut, Settings, User as UserIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { useLogout } from "@/hooks/use-logout";
import { useAuthStore } from "@/lib/auth/auth.store";

export function UserMenu() {
  const isMounted = useIsMounted();
  const storedUser = useAuthStore((state) => state.user);
  const logout = useLogout();
  const { setOpenMobile } = useSidebar();

  // The stored user only exists in the browser, so skip it while hydrating
  const user = isMounted ? storedUser : null;
  const name = user?.full_name || user?.name || "User";
  const role = user?.global_role?.replaceAll("_", " ");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          className="group-data-[collapsible=icon]:justify-center"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-sidebar-accent text-xs font-bold text-sidebar-primary">
              {name[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold">{name}</span>
            <span className="truncate text-xs text-sidebar-foreground/70 capitalize">
              {role}
            </span>
          </div>
          <ChevronsUpDown className="ml-auto group-data-[collapsible=icon]:hidden" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56" side="top" align="start">
        <DropdownMenuLabel className="grid font-normal">
          <span className="truncate text-sm font-semibold text-foreground">
            {name}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {user?.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile" onClick={() => setOpenMobile(false)}>
            <UserIcon />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings" onClick={() => setOpenMobile(false)}>
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={logout}>
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
