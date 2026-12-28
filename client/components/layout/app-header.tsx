"use client";

import { usePathname } from "next/navigation";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { getPageTitle } from "@/lib/constants/navigation";

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
      <div className="flex h-14 items-center gap-3 px-4 md:px-6">
        {/* Phones open the menu from the tab bar instead */}
        <SidebarTrigger className="hidden md:inline-flex" />
        <div className="hidden h-6 w-px bg-border md:block" />
        {/* The real heading is in PageHeader, which is visually hidden on phones */}
        <p
          className="truncate text-lg font-bold md:text-sm md:font-semibold"
          aria-hidden
        >
          {getPageTitle(pathname)}
        </p>
      </div>
    </header>
  );
}
