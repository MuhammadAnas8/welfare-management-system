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
        "rounded-xl border border-border bg-card p-4 md:p-5",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>
      </div>

      <p className="mt-2 text-2xl font-bold tracking-tight break-words tabular-nums">
        {value}
      </p>

      {trend !== undefined && (
        <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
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
