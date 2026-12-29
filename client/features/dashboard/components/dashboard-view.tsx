"use client";

import { useState } from "react";

import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { cn } from "@/lib/utils";

import { useDashboardStats } from "../dashboard.queries";
import { BranchFunds } from "./branch-funds";
import { CurrencyBreakdown } from "./currency-breakdown";
import { DashboardStats } from "./dashboard-stats";
import { FundsSummary } from "./funds-summary";
import { RecentDonations } from "./recent-donations";

export function DashboardView() {
  const [branchId, setBranchId] = useState<string>();
  const { data: stats, error, refetch, isPlaceholderData } =
    useDashboardStats(branchId);

  function selectBranch(id: string) {
    setBranchId(id);
    window.scrollTo({ top: 0 });
  }

  function renderStats() {
    if (error) return <ErrorState error={error} onRetry={refetch} />;
    if (!stats) {
      return (
        <>
          <Skeleton className="h-40 rounded-xl" />
          <LoadingState />
        </>
      );
    }

    return (
      <>
        <FundsSummary stats={stats} />
        <DashboardStats stats={stats} />
      </>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Dashboard"
        description="Funds and activity at a glance."
      />

      <BranchFilter value={branchId} onChange={setBranchId} />

      <div
        aria-busy={isPlaceholderData}
        className={cn(
          "space-y-4 transition-opacity md:space-y-6",
          isPlaceholderData && "opacity-50"
        )}
      >
        {renderStats()}

        <div className="grid items-start gap-4 md:gap-6 xl:grid-cols-2">
          {stats && !error && (
            <div className="grid min-w-0 gap-4 empty:hidden md:gap-6">
              <BranchFunds stats={stats} onSelect={selectBranch} />
              {stats.head_office && (
                <CurrencyBreakdown currencies={stats.currencies} />
              )}
            </div>
          )}
          <RecentDonations branchId={branchId} />
        </div>
      </div>
    </div>
  );
}
