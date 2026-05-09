"use client";
import {
  DashboardFilter,
  DashboardRange,
} from "@/components/shared/dashboard-filter";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/features/dashboard/components/dashboard-stats";
import { DashboardActivity } from "@/features/dashboard/components/dashboard-activity";
import { HandCoins, Receipt } from "lucide-react";
import { useState } from "react";
import { DashboardRecentDonations } from "@/features/dashboard/components/dashboard-recent-donations";
import { DashboardPendingApprovals } from "@/features/dashboard/components/pending-approvals";

export default function DashboardPage() {
  const [range, setRange] = useState<DashboardRange>("1m");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Overview of welfare operations, donations, and expenses."
      />
<div className="space-y-6">
  <DashboardStats />

  <div className="grid gap-6 xl:grid-cols-3">
    <div className="xl:col-span-2">
      <DashboardActivity />
    </div>

    <DashboardPendingApprovals />
  </div>

  <DashboardRecentDonations />
</div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatusBadge status="voided" />
        <EmptyState
          icon={Receipt}
          title="No expenses found"
          description="There are no expense records available right now."
        />
        <LoadingState rows={2} variant="table" />

      </div>
    </div>
  );
}
