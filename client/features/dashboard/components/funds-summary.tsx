import { formatCurrency, formatEstimate } from "@/lib/format";
import type {
  CurrencyFunds,
  DashboardStats,
  HeadOfficeFunds,
} from "@/types/api/stats.types";

import { estimatePkr, getUnratedCurrencies } from "../dashboard.utils";

interface SummaryProps {
  title: string;
  value: string;
  parts: { label: string; value: string }[];
  note?: string;
}

function Summary({ title, value, parts, note }: SummaryProps) {
  return (
    <section className="rounded-xl bg-primary p-4 text-primary-foreground sm:p-5">
      <h2 className="text-sm font-medium">{title}</h2>
      <p className="mt-1 text-3xl font-bold tracking-tight break-words sm:text-4xl">
        {value}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-primary-foreground/25 pt-3 sm:flex sm:gap-x-10">
        {parts.map((part) => (
          <div key={part.label}>
            <dt className="text-xs">{part.label}</dt>
            <dd className="text-sm font-semibold tabular-nums sm:text-base">
              {part.value}
            </dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-3 text-xs">{note}</p>}
    </section>
  );
}

function HeadOfficeSummary({
  headOffice,
  currencies,
}: {
  headOffice: HeadOfficeFunds;
  currencies: CurrencyFunds[];
}) {
  const inBranches = estimatePkr(currencies, (funds) => funds.available);
  const onTheWay =
    headOffice.on_the_way +
    estimatePkr(currencies, (funds) => funds.on_the_way);
  const unrated = getUnratedCurrencies(currencies);

  return (
    <Summary
      title="Head Office funds"
      value={formatCurrency(headOffice.available)}
      parts={[
        { label: "In branches", value: formatEstimate(inBranches) },
        { label: "On the way", value: formatEstimate(onTheWay) },
        {
          label: "Everything together",
          value: formatEstimate(headOffice.available + inBranches + onTheWay),
        },
      ]}
      note={
        unrated.length > 0
          ? `Estimates leave out ${unrated.join(", ")}, which has no rate.`
          : undefined
      }
    />
  );
}

/** Real money first. Anything marked with ≈ is an estimate. */
export function FundsSummary({ stats }: { stats: DashboardStats }) {
  if (stats.head_office) {
    return (
      <HeadOfficeSummary
        headOffice={stats.head_office}
        currencies={stats.currencies}
      />
    );
  }

  return stats.currencies.map((funds) => {
    const format = (amount: number) => formatCurrency(amount, funds.currency);

    return (
      <Summary
        key={funds.currency}
        title="Available funds"
        value={format(funds.available)}
        parts={[
          ...(funds.opening > 0
            ? [{ label: "Opening balance", value: format(funds.opening) }]
            : []),
          { label: "Donated", value: format(funds.donated) },
          { label: "Spent", value: format(funds.spent) },
          { label: "Sent", value: format(funds.sent) },
          { label: "Received", value: format(funds.received) },
        ]}
      />
    );
  });
}
