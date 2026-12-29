"use client";

import Link from "next/link";
import { HandCoins } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingRows } from "@/components/shared/loading-state";
import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { useDonations } from "@/features/donations/donations.queries";
import { formatCurrency, formatDate } from "@/lib/format";

export function RecentDonations({ branchId }: { branchId?: string }) {
  const { data, error, refetch } = useDonations({
    limit: 5,
    branch_id: branchId,
  });

  function renderBody() {
    if (error) return <ErrorState error={error} onRetry={refetch} plain />;
    if (!data) return <LoadingRows />;
    if (data.data.length === 0) {
      return <EmptyState icon={HandCoins} title="No donations yet" plain />;
    }

    return (
      <ul className="divide-y divide-border">
        {data.data.map((donation) => (
          <li key={donation.id}>
            <RecordRow
              title={donation.donor_name}
              subtitle={`${donation.branch_name} · ${formatDate(donation.donation_date)}`}
              value={formatCurrency(donation.amount, donation.currency)}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <SectionCard
      title="Recent donations"
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link href="/donations">See all</Link>
        </Button>
      }
    >
      {renderBody()}
    </SectionCard>
  );
}
