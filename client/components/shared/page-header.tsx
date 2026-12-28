"use client";

import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** The page's main action. On phones it floats at the bottom right. */
  primaryAction?: {
    label: string;
    icon: LucideIcon;
    onClick: () => void;
  };
  /** Extra controls. Shown under the header bar on phones. */
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  primaryAction,
  actions,
}: PageHeaderProps) {
  return (
    <>
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-4",
          // The header bar already shows the title on phones
          !actions && "max-md:sr-only"
        )}
      >
        <div className="min-w-0 space-y-1 max-md:sr-only">
          <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-muted-foreground lg:text-base">
              {description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 max-md:w-full">
          {actions}
          {primaryAction && (
            <Button onClick={primaryAction.onClick} className="hidden md:flex">
              <primaryAction.icon />
              {primaryAction.label}
            </Button>
          )}
        </div>
      </div>

      {primaryAction && (
        <Button
          data-slot="floating-action"
          onClick={primaryAction.onClick}
          className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 h-14 rounded-full px-5 text-base font-semibold shadow-lg md:hidden"
        >
          <primaryAction.icon className="size-5" />
          {primaryAction.label}
        </Button>
      )}
    </>
  );
}
