import { cn } from "@/lib/utils";

const statusStyles = {
  approved:
    "bg-emerald-50 text-emerald-700 border-emerald-200",

  pending:
    "bg-amber-50 text-amber-700 border-amber-200",

  rejected:
    "bg-red-50 text-red-700 border-red-200",

  voided:
    "bg-slate-100 text-slate-600 border-slate-200",

  draft:
    "bg-blue-50 text-blue-700 border-blue-200",
};

interface StatusBadgeProps {
  status: keyof typeof statusStyles;
}

export function StatusBadge({
  status,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium capitalize",
        statusStyles[status]
      )}
    >
      {status}
    </span>
  );
}