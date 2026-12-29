"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Info } from "lucide-react";

import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { useAuthStore } from "@/lib/auth/auth.store";
import { ORGANIZATION } from "@/lib/constants/organization";
import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
  getPeriodLabel,
  parsePeriod,
  toPeriodParams,
  type PeriodChoice,
} from "../reports.period";
import { useReport, useReportPdf, useReportRecords } from "../reports.queries";
import { getBalanceCards, getScopeName, hasActivity } from "../reports.utils";
import { PeriodPicker } from "./period-picker";
import { ReportActions } from "./report-actions";
import { ReportBalance } from "./report-balance";
import { ReportBranches } from "./report-branches";
import { ReportCategories } from "./report-categories";
import { ReportEstimate } from "./report-estimate";
import { ReportMonths } from "./report-months";
import type { ReportOptions } from "./report-options-dialog";

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2.5 text-sm">
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** The choices are in the address, so refresh and back keep them */
function useReportChoice() {
  const searchParams = useSearchParams();
  const period = parsePeriod(searchParams);
  const branchId = searchParams.get("branch") ?? undefined;

  function setChoice(nextPeriod: PeriodChoice, nextBranchId?: string) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(toPeriodParams(nextPeriod))) {
      params.set(key, String(value));
    }
    if (nextBranchId) params.set("branch", nextBranchId);
    window.history.replaceState(null, "", `?${params}`);
  }

  return { period, branchId, setChoice };
}

export function ReportsView() {
  const { period, branchId, setChoice } = useReportChoice();
  const [options, setOptions] = useState<ReportOptions>({
    includeRecords: false,
    includeDonors: false,
  });
  const user = useAuthStore((state) => state.user);

  const params = { ...toPeriodParams(period), branch_id: branchId };
  const { data: report, error, refetch, isPlaceholderData } = useReport(params);
  const records = useReportRecords(
    { ...params, include_donors: options.includeDonors },
    options.includeRecords
  );

  // While another period loads, the old report stays on screen but gets no PDF
  const isReady =
    report &&
    !error &&
    !isPlaceholderData &&
    (!options.includeRecords || records.data);
  const pdf = useReportPdf(
    isReady
      ? {
          report,
          period,
          records: options.includeRecords ? (records.data ?? null) : null,
          madeBy: user?.full_name || user?.name || user?.email || "",
        }
      : null
  );

  function selectBranch(id: string) {
    setChoice(period, id);
    window.scrollTo({ top: 0 });
  }

  function getActionError() {
    if (options.includeRecords && records.error) {
      return {
        message: "Couldn't load the records",
        onRetry: () => void records.refetch(),
      };
    }
    if (pdf.error) {
      return {
        message: "Couldn't make the PDF",
        onRetry: () => void pdf.refetch(),
      };
    }
  }

  function renderRecordsNote() {
    if (!options.includeRecords || !records.data) return null;

    const { is_too_long, total, limit } = records.data;
    if (is_too_long) {
      return (
        <Note>
          This report has {formatNumber(total)} records and the PDF can list{" "}
          {formatNumber(limit)}, so they are left out. Choose a shorter period
          {!branchId && " or one branch"}.
        </Note>
      );
    }
    return (
      <Note>
        The PDF also lists{" "}
        {total === 1 ? "1 record" : `${formatNumber(total)} records`}
        {options.includeDonors ? ", with donor names" : ", without donor names"}
        .
      </Note>
    );
  }

  function renderReport() {
    if (error) return <ErrorState error={error} onRetry={refetch} />;
    if (!report) {
      return (
        <>
          <Skeleton className="h-80 rounded-xl" />
          <LoadingState variant="table" />
        </>
      );
    }

    return (
      <>
        {!report.period.is_complete && (
          <Note>So far, up to {formatDate(new Date().toISOString())}</Note>
        )}
        {!hasActivity(report) && <Note>No activity in this period</Note>}
        {renderRecordsNote()}

        <ReportBalance cards={getBalanceCards(report, period)} />
        <ReportEstimate report={report} />
        <ReportBranches report={report} onSelect={selectBranch} />
        <div className="grid items-start gap-4 *:min-w-0 empty:hidden md:gap-6 xl:grid-cols-2">
          <ReportCategories report={report} />
          <ReportMonths report={report} />
        </div>
      </>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex items-center justify-between gap-4 max-md:contents">
        <PageHeader
          title="Reports"
          description="What came in, what went out and what is left."
        />
        {!error && (
          <ReportActions
            title={
              report
                ? `${ORGANIZATION.name}: ${getScopeName(report)}, ${getPeriodLabel(period)}`
                : ORGANIZATION.name
            }
            file={pdf.data}
            error={getActionError()}
            options={options}
            onOptionsChange={setOptions}
          />
        )}
      </div>

      <div className="grid gap-2 md:flex md:flex-wrap md:items-center">
        <PeriodPicker
          value={period}
          onChange={(next) => setChoice(next, branchId)}
        />
        <BranchFilter
          managedOnly
          value={branchId}
          onChange={(next) => setChoice(period, next)}
        />
      </div>

      <div
        aria-busy={isPlaceholderData}
        className={cn(
          "space-y-4 transition-opacity md:space-y-6",
          isPlaceholderData && "opacity-50"
        )}
      >
        {renderReport()}
      </div>
    </div>
  );
}
