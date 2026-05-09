import {
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  Receipt,
} from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";

const activities = [
  {
    id: 1,
    title: "New donation received",
    description: "Ahmad Ali donated ₨ 15,000",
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
    <div className="rounded-3xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h3 className="text-base font-semibold tracking-tight">
            Recent Activity
          </h3>

          <p className="text-sm text-muted-foreground">
            Latest welfare operations and updates
          </p>
        </div>
      </div>

      <div className="divide-y divide-border">
        {activities.map((activity) => {
          const Icon = activity.icon;

          return (
            <div
              key={activity.id}
              className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-muted/30"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-5" />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold">
                    {activity.title}
                  </h4>

                  <StatusBadge status={activity.status} />
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {activity.description}
                </p>

                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock3 className="size-3.5" />

                  <span>{activity.time}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}