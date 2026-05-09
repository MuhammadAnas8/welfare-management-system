"use client";

import * as React from "react";
import { usePermissions } from "@/hooks/use-permissions";
import { UserPermissions } from "@/lib/auth/auth.types";

interface CanProps {
  permission?: keyof UserPermissions;

  any?: (keyof UserPermissions)[];

  all?: (keyof UserPermissions)[];

  children: React.ReactNode;

  fallback?: React.ReactNode;
}

export function Can({
  permission,
  any,
  all,
  children,
  fallback = null,
}: CanProps) {
  const { can, any: anyPerm, all: allPerm } = usePermissions();

  let hasPermission = false;

  if (permission) {
    hasPermission = can(permission);
  } else if (any) {
    hasPermission = anyPerm(any);
  } else if (all) {
    hasPermission = allPerm(all);
  }

  if (!hasPermission) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
