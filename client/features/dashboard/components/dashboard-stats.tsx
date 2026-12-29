import { ArrowLeftRight, HandCoins, Hourglass, Receipt } from "lucide-react";

import { usePermissions } from "@/hooks/use-permissions";
import { StatCard } from "@/components/shared/stat-card";
import { formatCurrency, formatEstimate, formatNumber } from "@/lib/format";
import type {
  CurrencyFunds,
  DashboardStats as Stats,
} from "@/types/api/stats.types";

import { estimatePkr } from "../dashboard.utils";

export function DashboardStats({ stats }: { stats: Stats }) {
  const { currencies, branches, head_office: headOffice } = stats;
  const { canConfirmMoney } = usePermissions();

  // Others see the count too, but nothing in it is for them to confirm
  const canConfirm = headOffice
    ? canConfirmMoney(null)
    : branches.some((branch) => canConfirmMoney(branch.id));

  /** Several currencies can only be added up as an estimate */
  function formatTotal(
    getAmount: (funds: CurrencyFunds) => number,
    headOfficeAmount = 0
  ) {
    if (headOffice) {
      return formatEstimate(
        headOfficeAmount + estimatePkr(currencies, getAmount)
      );
    }
    return (
      currencies
        .map((funds) => formatCurrency(getAmount(funds), funds.currency))
        .join(" + ") || "—"
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <StatCard
        title="Donated this month"
        value={formatTotal(
          (funds) => funds.donated_this_month,
          headOffice?.donated_this_month
        )}
        hint={`Last month ${formatTotal(
          (funds) => funds.donated_last_month,
          headOffice?.donated_last_month
        )}`}
        icon={HandCoins}
        href="/donations"
      />
      <StatCard
        title="Spent this month"
        value={formatTotal(
          (funds) => funds.spent_this_month,
          headOffice?.spent_this_month
        )}
        hint={`Last month ${formatTotal(
          (funds) => funds.spent_last_month,
          headOffice?.spent_last_month
        )}`}
        icon={Receipt}
        href="/expenses"
      />
      <StatCard
        title="Transfers to confirm"
        value={formatNumber(stats.transfers_to_confirm)}
        hint={
          stats.open_requests === 1
            ? "1 request for funds"
            : `${formatNumber(stats.open_requests)} requests for funds`
        }
        icon={ArrowLeftRight}
        href={`/transfers?status=${canConfirm ? "to_confirm" : "pending"}`}
      />
      <StatCard
        title="Expenses to approve"
        value={formatNumber(stats.expenses_to_approve)}
        hint={
          headOffice ? "Waiting for Head Office" : "Waiting for a branch admin"
        }
        icon={Hourglass}
        href={`/expenses?status=${headOffice ? "pending" : "draft"}`}
      />
    </div>
  );
}
