import { cn } from "@/lib/utils";

const statusStyles = {
  approved: "border-success/20 bg-success-muted text-success",
  received: "border-success/20 bg-success-muted text-success",
  active: "border-success/20 bg-success-muted text-success",
  requested: "border-warning/20 bg-warning-muted text-warning",
  pending: "border-warning/20 bg-warning-muted text-warning",
  rejected: "border-destructive/20 bg-destructive/10 text-destructive",
  voided: "border-border bg-muted text-muted-foreground line-through",
  inactive: "border-border bg-muted text-muted-foreground",
  draft: "border-border bg-card text-foreground",
};

export type Status = keyof typeof statusStyles;

interface StatusBadgeProps {
  status: Status;
  /** Shown instead of the status name */
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap first-letter:uppercase",
        statusStyles[status]
      )}
    >
      {label ?? status}
    </span>
  );
}
