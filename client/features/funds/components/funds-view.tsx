"use client";

import { useState } from "react";

import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import { formatCurrency, formatDate } from "@/lib/format";
import type { OpeningBalance, ReferenceRate } from "@/types/api/funds.types";

import {
  useFundsSetup,
  useSetOpeningBalance,
  useSetReferenceRate,
} from "../funds.queries";
import { AmountDialog } from "./amount-dialog";

type OpenDialog =
  | { type: "balance"; balance: OpeningBalance }
  | { type: "rate"; rate: ReferenceRate };

export function FundsView() {
  const { data, error, refetch } = useFundsSetup();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const setOpeningBalance = useSetOpeningBalance();
  const setReferenceRate = useSetReferenceRate();
  const closeDialog = () => setDialog(null);

  function renderBody() {
    if (error) return <ErrorState error={error} onRetry={refetch} />;
    if (!data) return <LoadingState />;

    return (
      <div className="grid items-start gap-4 md:gap-6 xl:grid-cols-2">
        <SectionCard
          title="Opening balances"
          description="Money each one already had before its first record here. Tap to change."
        >
          <ul className="divide-y divide-border">
            {data.opening_balances.map((balance) => (
              <li key={balance.branch_id ?? HEAD_OFFICE}>
                <RecordRow
                  title={balance.name}
                  value={formatCurrency(balance.amount, balance.currency)}
                  onClick={() => setDialog({ type: "balance", balance })}
                />
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Reference rates"
          description="Only for estimates, until a real transfer sets the rate. Tap to change."
        >
          <ul className="divide-y divide-border">
            {data.reference_rates.map((rate) => (
              <li key={rate.currency}>
                <RecordRow
                  title={`1 ${rate.currency}`}
                  subtitle={`${rate.name} · ${formatDate(rate.updated_at)}`}
                  value={formatCurrency(rate.rate)}
                  onClick={() => setDialog({ type: "rate", rate })}
                />
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Balances & Rates"
        description="Where the money started, and rates for estimates."
      />

      {renderBody()}

      {dialog?.type === "balance" && (
        <AmountDialog
          title="Opening balance"
          description={`What ${dialog.balance.name} had before its first record here. Don't include donations you will record yourself.`}
          label="Amount"
          currency={dialog.balance.currency}
          defaultAmount={dialog.balance.amount || undefined}
          allowZero
          isSubmitting={setOpeningBalance.isPending}
          onSave={(amount) =>
            setOpeningBalance.mutate(
              { branch_id: dialog.balance.branch_id ?? undefined, amount },
              { onSuccess: closeDialog }
            )
          }
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "rate" && (
        <AmountDialog
          title={`Rate for ${dialog.rate.currency}`}
          description={`How many rupees 1 ${dialog.rate.currency} is worth. It changes estimates only, never real balances.`}
          label={`1 ${dialog.rate.currency} in rupees`}
          currency="PKR"
          defaultAmount={dialog.rate.rate}
          isSubmitting={setReferenceRate.isPending}
          onSave={(rate) =>
            setReferenceRate.mutate(
              { currency: dialog.rate.currency, rate },
              { onSuccess: closeDialog }
            )
          }
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
