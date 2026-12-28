import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { CurrencyTotal } from "@/types/api/stats.types";

/** Shows what was really received and the rate behind each PKR total. */
export function CurrencyBreakdown({ totals }: { totals: CurrencyTotal[] }) {
  // Nothing was converted, so there is nothing to explain
  if (totals.every(({ currency }) => currency === "PKR")) return null;

  return (
    <SectionCard
      title="Donations by currency"
      description="Converted to PKR at fixed rates"
    >
      <ul className="divide-y divide-border">
        {totals.map(({ currency, amount, count, rate, pkr }) => (
          <li key={currency}>
            <RecordRow
              title={formatCurrency(amount, currency)}
              subtitle={[
                `${formatNumber(count)} ${count === 1 ? "donation" : "donations"}`,
                currency !== "PKR" && `1 ${currency} = ${formatCurrency(rate)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
              value={formatCurrency(pkr)}
            />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
