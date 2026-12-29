import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { getCategoryLabel } from "@/features/expenses/expenses.utils";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { Report } from "@/types/api/reports.types";

import { getCategoryGroups, getCategoryNote } from "../reports.utils";

/** Hidden when nothing was spent. */
export function ReportCategories({ report }: { report: Report }) {
  const groups = getCategoryGroups(report);
  if (groups.length === 0) return null;

  return (
    <SectionCard
      title="Spending by category"
      description={getCategoryNote(report)}
    >
      {groups.map(({ key, title, total, currency, rows }) => (
        <div key={key} className="border-b border-border last:border-b-0">
          <div className="flex items-baseline justify-between gap-3 bg-muted/50 px-4 py-2 text-sm font-semibold md:px-5">
            <h3>{title}</h3>
            <p className="text-right tabular-nums">
              {formatCurrency(total, currency)}
            </p>
          </div>
          <ul className="divide-y divide-border">
            {rows.map(({ category, amount, count }) => (
              <li key={category}>
                <RecordRow
                  title={getCategoryLabel(category)}
                  subtitle={
                    count === 1
                      ? "1 expense"
                      : `${formatNumber(count)} expenses`
                  }
                  value={formatCurrency(amount, currency)}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </SectionCard>
  );
}
