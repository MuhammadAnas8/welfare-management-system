import Link from "next/link";

import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";

// TODO: placeholder data until the expenses API is connected
const approvals = [
  { id: 1, title: "Medical Assistance", amount: 12000, requestedBy: "Muhammad Bilal" },
  { id: 2, title: "Widow Support Fund", amount: 8500, requestedBy: "Ahmed Raza" },
  { id: 3, title: "Emergency Aid", amount: 15000, requestedBy: "Usman Ali" },
];

export function DashboardPendingApprovals() {
  return (
    <SectionCard
      title="Pending Approvals"
      description="Requests awaiting approval"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/expenses">View all</Link>
        </Button>
      }
    >
      <ul className="divide-y divide-border">
        {approvals.map(({ id, title, amount, requestedBy }) => (
          <li key={id} className="flex items-start justify-between gap-4 p-4 md:px-5">
            <div className="min-w-0 space-y-1">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="text-xs text-muted-foreground">
                Requested by {requestedBy}
              </p>
            </div>
            <div className="shrink-0 space-y-1 text-right">
              <p className="text-sm font-semibold tabular-nums">
                {formatCurrency(amount)}
              </p>
              <StatusBadge status="pending" />
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
