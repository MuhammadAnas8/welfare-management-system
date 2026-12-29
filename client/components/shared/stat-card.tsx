import {
  ArrowDownRight,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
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
  const isPositive = trend ? trend >= 0 : true;

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md",
        className
      )}
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-primary/70" />

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">
              {title}
            </p>

            <h3 className="text-3xl font-bold tracking-tight text-foreground">
              {value}
            </h3>
          </div>

          {trend !== undefined && (
            <div
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold",
                isPositive
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              )}
            >
              {isPositive ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownRight className="size-3.5" />
              )}

              <span>
                {Math.abs(trend)}%
              </span>

              {trendLabel && (
                <span className="text-muted-foreground">
                  {trendLabel}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-primary/10 bg-primary/8 text-primary transition-transform duration-300 group-hover:scale-105">
          <Icon className="size-6" />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4">
        <p className="text-xs text-muted-foreground">
          Updated just now
        </p>

        <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-3/4 rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}