import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  /** One line that gives the value context */
  hint?: string;
  icon: LucideIcon;
  /** Opens this page when tapped */
  href?: string;
}

export function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  href,
}: StatCardProps) {
  const className = "block rounded-xl border border-border bg-card p-3 sm:p-4";
  const content = (
    <>
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
        <Icon className="size-4 shrink-0 text-primary" aria-hidden />
        {title}
      </p>
      <p className="mt-1.5 text-base font-bold tracking-tight break-words tabular-nums min-[360px]:text-lg sm:text-xl">
        {value}
      </p>
      {hint && (
        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{hint}</p>
      )}
    </>
  );

  if (!href) return <div className={className}>{content}</div>;

  return (
    <Link
      href={href}
      className={cn(
        className,
        "outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
      )}
    >
      {content}
    </Link>
  );
}
