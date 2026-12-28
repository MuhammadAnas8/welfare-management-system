import { ArrowUpRight, BadgeCheck, Receipt } from "lucide-react";

import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency } from "@/lib/format";

// TODO: placeholder data until an activity API exists
const activities = [
  {
    id: 1,
    title: "New donation received",
    description: `Ahmad Ali donated ${formatCurrency(15000)}`,
    time: "5 mins ago",
    status: "approved" as const,
    icon: ArrowUpRight,
  },
  {
    id: 2,
    title: "Expense request submitted",
    description: "Medical assistance expense pending",
    time: "20 mins ago",
    status: "pending" as const,
    icon: Receipt,
  },
  {
    id: 3,
    title: "Branch report approved",
    description: "Monthly branch report finalized",
    time: "1 hour ago",
    status: "approved" as const,
    icon: BadgeCheck,
  },
];

export function DashboardActivity() {
  return (
    <SectionCard
      title="Recent Activity"
      description="Latest welfare operations and updates"
    >
      <ul className="divide-y divide-border">
        {activities.map(({ id, title, description, time, status, icon: Icon }) => (
          <li key={id} className="flex items-start gap-3 p-4 md:px-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{title}</h3>
                <StatusBadge status={status} />
              </div>
              <p className="text-sm text-muted-foreground">{description}</p>
              <p className="text-xs text-muted-foreground">{time}</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
