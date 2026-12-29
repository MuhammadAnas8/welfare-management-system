"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { AccessDenied } from "@/components/shared/access-denied";
import { LoadingState } from "@/components/shared/loading-state";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { useLogout } from "@/hooks/use-logout";
import { usePermissions } from "@/hooks/use-permissions";
import { useSession } from "@/hooks/use-session";
import { useAuthStore } from "@/lib/auth/auth.store";
import { findNavItem } from "@/lib/constants/navigation";

/**
 * Blocks pages the user can't open, using the permissions in navigation.ts.
 * This is only for the UI: the server enforces the real rules.
 */
export function SessionGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMounted = useIsMounted();
  const token = useAuthStore((state) => state.token);
  const { can } = usePermissions();
  const logout = useLogout();

  useSession();

  // The cookie got us past proxy.ts, but there is no stored session behind it
  const isSessionMissing = isMounted && !token;

  useEffect(() => {
    if (isSessionMissing) logout();
  }, [isSessionMissing, logout]);

  if (!isMounted || !token) return <LoadingState />;

  const permission = findNavItem(pathname)?.permission;
  if (permission && !can(permission)) return <AccessDenied />;

  return children;
}
