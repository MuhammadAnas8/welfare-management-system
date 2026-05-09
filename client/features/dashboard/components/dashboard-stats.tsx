import {
  Building2,
  HandCoins,
  Receipt,
  Wallet,
} from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";

export function DashboardStats() {
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
      <StatCard
        title="Total Donations"
        value="₨ 250,000"
        icon={HandCoins}
        trend={12}
        trendLabel="vs previous month"
      />

      <StatCard
        title="Approved Expenses"
        value="₨ 86,500"
        icon={Receipt}
        trend={8}
        trendLabel="vs previous month"
      />

      <StatCard
        title="Available Funds"
        value="₨ 163,500"
        icon={Wallet}
        trend={-4}
        trendLabel="vs previous month"
      />

      <StatCard
        title="Active Branches"
        value="12"
        icon={Building2}
        trend={2}
        trendLabel="new this year"
      />
    </div>
  );
}