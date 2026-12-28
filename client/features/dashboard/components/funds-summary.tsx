import { formatCurrency } from "@/lib/format";
import type { DashboardStats } from "@/types/api/stats.types";

/** The headline number and how it is made up. */
export function FundsSummary({ stats }: { stats: DashboardStats }) {
  const parts = [
    { label: "Donated", value: stats.donations_total },
    { label: "Spent", value: stats.spent_total },
    ...(stats.sent_to_ho > 0
      ? [{ label: "Sent to Head Office", value: stats.sent_to_ho }]
      : []),
  ];

  return (
    <section className="rounded-xl bg-primary p-4 text-primary-foreground sm:p-5">
      <h2 className="text-sm font-medium">Available funds</h2>
      <p className="mt-1 text-3xl font-bold tracking-tight break-words sm:text-4xl">
        {formatCurrency(stats.available)}
      </p>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-primary-foreground/25 pt-3">
        {parts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs">{label}</dt>
            <dd className="text-sm font-semibold tabular-nums sm:text-base">
              {formatCurrency(value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
