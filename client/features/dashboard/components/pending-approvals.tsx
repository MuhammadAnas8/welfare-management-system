import {
  ArrowRight,
  BadgeAlert,
  Receipt,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";

const approvals = [
  {
    id: 1,
    title: "Medical Assistance",
    amount: "₨ 12,000",
    requestedBy: "Muhammad Bilal",
    type: "Expense Request",
    status: "pending" as const,
    icon: Receipt,
  },
  {
    id: 2,
    title: "Widow Support Fund",
    amount: "₨ 8,500",
    requestedBy: "Ahmed Raza",
    type: "Donation Allocation",
    status: "pending" as const,
    icon: BadgeAlert,
  },
  {
    id: 3,
    title: "Emergency Aid",
    amount: "₨ 15,000",
    requestedBy: "Usman Ali",
    type: "Expense Request",
    status: "pending" as const,
    icon: Receipt,
  },
];

export function DashboardPendingApprovals() {
  return (
    <div className="rounded-3xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h3 className="text-base font-semibold tracking-tight">
            Pending Approvals
          </h3>

          <p className="text-sm text-muted-foreground">
            Requests awaiting approval
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="gap-1 rounded-xl"
        >
          View All

          <ArrowRight className="size-4" />
        </Button>
      </div>

      <div className="space-y-4 p-5">
        {approvals.map((approval) => {
          const Icon = approval.icon;

          return (
            <div
              key={approval.id}
              className="rounded-2xl border border-border bg-muted/20 p-4 transition-colors hover:bg-muted/40"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <Icon className="size-5" />
                  </div>

                  <div className="space-y-2">
                    <div>
                      <h4 className="text-sm font-semibold">
                        {approval.title}
                      </h4>

                      <p className="text-xs text-muted-foreground">
                        {approval.type}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <UserRound className="size-3.5" />

                      <span>
                        Requested by {approval.requestedBy}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-right">
                  <p className="text-sm font-bold tracking-tight">
                    {approval.amount}
                  </p>

                  <StatusBadge status={approval.status} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}