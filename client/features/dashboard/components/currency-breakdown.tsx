import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { formatCurrency, formatEstimate } from "@/lib/format";
import type { CurrencyFunds } from "@/types/api/stats.types";

/** What branches really hold, with the estimate and the rate behind it. */
export function CurrencyBreakdown({
  currencies,
}: {
  currencies: CurrencyFunds[];
}) {
  const held = currencies.filter(
    ({ available, on_the_way }) => available > 0 || on_the_way > 0
  );
  if (held.length === 0) return null;

  return (
    <SectionCard
      title="Held in branches"
      description="Estimates use the latest transfer, or a reference rate before the first one"
    >
      <ul className="divide-y divide-border">
        {held.map(
          ({ currency, available, on_the_way, rate, is_reference_rate }) => (
            <li key={currency}>
              <RecordRow
                title={formatCurrency(available, currency)}
                subtitle={
                  [
                    currency !== "PKR" &&
                      (rate
                        ? `1 ${currency} = ${formatCurrency(rate)}${is_reference_rate ? " (reference)" : ""}`
                        : "No rate yet"),
                    on_the_way > 0 &&
                      `${formatCurrency(on_the_way, currency)} on the way`,
                  ]
                    .filter(Boolean)
                    .join(" · ") || undefined
                }
                value={
                  currency !== "PKR" && rate !== null
                    ? formatEstimate(available * rate)
                    : undefined
                }
              />
            </li>
          )
        )}
      </ul>
    </SectionCard>
  );
}
