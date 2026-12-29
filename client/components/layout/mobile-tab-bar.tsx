"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { useSidebar } from "@/components/ui/sidebar";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { usePermissions } from "@/hooks/use-permissions";
import { isActiveRoute, NAV_GROUPS } from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";

const TABS = NAV_GROUPS.flatMap((group) => group.items).filter(
  (item) => item.isTab
);

function tabClass(isActive: boolean) {
  return cn(
    "flex h-16 min-w-0 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium min-[360px]:text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-muted",
    isActive ? "text-primary" : "text-muted-foreground"
  );
}

/** Main navigation on phones. "More" opens the full menu. */
export function MobileTabBar() {
  const pathname = usePathname();
  const isMounted = useIsMounted();
  const { can } = usePermissions();
  const { openMobile, setOpenMobile } = useSidebar();

  const tabs = TABS.filter(
    (item) => !item.permission || (isMounted && can(item.permission))
  );
  const isOnTab = tabs.some((item) => isActiveRoute(pathname, item.url));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-safe md:hidden"
    >
      <div className="grid auto-cols-fr grid-flow-col">
        {tabs.map((item) => {
          const isActive = isActiveRoute(pathname, item.url);

          return (
            <Link
              key={item.url}
              href={item.url}
              aria-current={isActive ? "page" : undefined}
              className={tabClass(isActive)}
            >
              <item.icon className="size-5" aria-hidden />
              <span className="max-w-full truncate">{item.title}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={openMobile}
          onClick={() => setOpenMobile(true)}
          className={tabClass(!isOnTab)}
        >
          <Menu className="size-5" aria-hidden />
          More
        </button>
      </div>
    </nav>
  );
}
