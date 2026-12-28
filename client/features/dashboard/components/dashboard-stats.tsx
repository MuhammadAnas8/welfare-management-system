import {
  Building2,
  HandCoins,
  Receipt,
  Wallet,
} from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";
import { formatCurrency } from "@/lib/format";

// TODO: placeholder data until the stats API is connected
export function DashboardStats() {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <StatCard
        title="Total Donations"
        value={formatCurrency(250000)}
        icon={HandCoins}
        trend={12}
        trendLabel="vs previous month"
      />

      <StatCard
        title="Approved Expenses"
        value={formatCurrency(86500)}
        icon={Receipt}
        trend={8}
        trendLabel="vs previous month"
      />

      <StatCard
        title="Available Funds"
        value={formatCurrency(163500)}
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
