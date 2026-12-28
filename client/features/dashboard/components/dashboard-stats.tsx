import { ArrowLeftRight, HandCoins, Hourglass, Receipt } from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { DashboardStats as Stats } from "@/types/api/stats.types";

export function DashboardStats({ stats }: { stats: Stats }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <StatCard
        title="Donated this month"
        value={formatCurrency(stats.donations_this_month)}
        hint={`Last month ${formatCurrency(stats.donations_last_month)}`}
        icon={HandCoins}
      />
      <StatCard
        title="Spent this month"
        value={formatCurrency(stats.spent_this_month)}
        hint={`Last month ${formatCurrency(stats.spent_last_month)}`}
        icon={Receipt}
      />
      <StatCard
        title="Expenses to approve"
        value={formatNumber(stats.pending_expenses_count)}
        hint={formatCurrency(stats.pending_expenses_amount)}
        icon={Hourglass}
      />
      <StatCard
        title="Transfers to confirm"
        value={formatNumber(stats.pending_transfers_count)}
        hint={formatCurrency(stats.pending_transfers_amount)}
        icon={ArrowLeftRight}
      />
    </div>
  );
}
