"use client";

import { usePathname } from "next/navigation";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { findNavItem } from "@/lib/constants/navigation";

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm md:h-16 md:px-6">
      <SidebarTrigger className="size-10 md:size-9" />
      <div className="h-6 w-px bg-border" />
      <p className="truncate text-sm font-semibold">
        {findNavItem(pathname)?.title ?? "Seri Welfare"}
      </p>
    </header>
  );
}
