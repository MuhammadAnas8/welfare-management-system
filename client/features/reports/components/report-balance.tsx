import { DetailList } from "@/components/shared/detail-list";
import { SectionCard } from "@/components/shared/section-card";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { BalanceCard } from "../reports.utils";

function Balance({ card }: { card: BalanceCard }) {
  const { title, totals, rows } = card;
  const format = (amount: number) => formatCurrency(amount, totals.currency);

  return (
    <SectionCard title={title}>
      <div className="px-4 pt-4 pb-2 md:px-5">
        <p className="text-sm text-muted-foreground">Closing balance</p>
        <p className="mt-0.5 text-2xl font-bold tracking-tight break-words tabular-nums">
          {format(totals.closing)}
        </p>
        {totals.on_the_way > 0 && (
          <p className="mt-1 text-xs text-muted-foreground">
            Another {format(totals.on_the_way)} was sent and is on the way
          </p>
        )}
        <div className="mt-3 border-t border-border">
          <DetailList
            items={rows.map(({ label, amount, hint }) => ({
              label,
              value: (
                <>
                  <span className="tabular-nums">{format(amount)}</span>
                  {hint && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {hint}
                    </span>
                  )}
                </>
              ),
            }))}
          />
        </div>
      </div>
    </SectionCard>
  );
}

/** How the closing balance was reached. Currencies are never added together. */
export function ReportBalance({ cards }: { cards: BalanceCard[] }) {
  return (
    <div
      className={cn(
        "grid items-start gap-4 md:gap-6",
        cards.length > 1 && "lg:grid-cols-2",
        cards.length > 2 && "xl:grid-cols-3"
      )}
    >
      {cards.map((card) => (
        <Balance key={card.title} card={card} />
      ))}
    </div>
  );
}
