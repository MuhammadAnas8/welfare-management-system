import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  /** Percentage change */
  trend?: number;
  trendLabel?: string;
  className?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendLabel,
  className,
}: StatCardProps) {
  const isUp = (trend ?? 0) >= 0;
  const TrendIcon = isUp ? ArrowUpRight : ArrowDownRight;

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-3 sm:p-4 lg:p-5",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground sm:text-sm">{title}</p>
        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:size-9">
          <Icon className="size-4 sm:size-5" />
        </div>
      </div>

      <p className="mt-1 text-base font-bold min-[360px]:text-lg sm:mt-2 sm:text-2xl tracking-tight break-words tabular-nums">
        {value}
      </p>

      {trend !== undefined && (
        <p className="mt-1 flex flex-wrap items-center gap-x-1 sm:mt-2 text-xs text-muted-foreground">
          <TrendIcon
            className={cn("size-4", isUp ? "text-success" : "text-destructive")}
            aria-hidden
          />
          <span
            className={cn(
              "font-semibold tabular-nums",
              isUp ? "text-success" : "text-destructive"
            )}
          >
            {isUp ? "+" : "-"}
            {Math.abs(trend)}%
          </span>
          {trendLabel}
        </p>
      )}
    </div>
  );
}
