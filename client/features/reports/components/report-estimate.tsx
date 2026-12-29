import { SectionCard } from "@/components/shared/section-card";
import { formatEstimate } from "@/lib/format";
import type { Report } from "@/types/api/reports.types";

import { getEstimate } from "../reports.utils";

/** Hidden unless the report covers the whole organisation. */
export function ReportEstimate({ report }: { report: Report }) {
  const estimate = getEstimate(report);
  if (!estimate) return null;

  const { total, rates, unrated } = estimate;

  return (
    <SectionCard
      title="Estimated total in PKR"
      description="Head Office, branches and money on the way"
    >
      <div className="space-y-1 p-4 md:px-5">
        <p className="text-2xl font-bold tracking-tight break-words tabular-nums">
          {formatEstimate(total)}
        </p>
        {rates.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Rates: {rates.join(", ")}. From the last transfer before the period
            ended, or a reference rate if there was none.
          </p>
        )}
        {unrated.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Leaves out {unrated.join(", ")}, which has no rate.
          </p>
        )}
      </div>
    </SectionCard>
  );
}
