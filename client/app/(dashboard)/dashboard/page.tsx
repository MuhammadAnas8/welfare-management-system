import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { DashboardActivity } from "@/features/dashboard/components/dashboard-activity";
import { DashboardRecentDonations } from "@/features/dashboard/components/dashboard-recent-donations";
import { DashboardStats } from "@/features/dashboard/components/dashboard-stats";
import { DashboardPendingApprovals } from "@/features/dashboard/components/pending-approvals";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Dashboard"
        description="Overview of welfare operations, donations, and expenses."
      />
      <DashboardStats />
      <div className="grid items-start gap-4 md:gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <DashboardActivity />
        </div>
        <DashboardPendingApprovals />
      </div>
      <DashboardRecentDonations />
    </div>
  );
}
