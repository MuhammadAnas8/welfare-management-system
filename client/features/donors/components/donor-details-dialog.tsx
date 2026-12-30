"use client";

import { MessageCircle, Pencil } from "lucide-react";

import { FormDialog } from "@/components/forms/form-dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { DetailList } from "@/components/shared/detail-list";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { formatMonths } from "@/lib/dates";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Donor } from "@/types/api/donors.types";

import { useDonor, useUpdateDonor } from "../donors.queries";
import {
  getPaidBadge,
  getReminderUrl,
  getTotalGiven,
  isDue,
} from "../donors.utils";
import { DonorMonths } from "./donor-months";

interface DonorDetailsDialogProps {
  donor: Donor;
  onEdit: () => void;
  onClose: () => void;
}

export function DonorDetailsDialog({
  donor,
  onEdit,
  onClose,
}: DonorDetailsDialogProps) {
  const { data, error, refetch } = useDonor(donor.id);
  const updateDonor = useUpdateDonor();
  const { canRecordInBranch } = usePermissions();

  // Newer than the row that was tapped
  const current = data ?? donor;
  const reminderUrl = isDue(current) ? getReminderUrl(current) : null;

  function renderDonations() {
    if (error) return <ErrorState error={error} onRetry={refetch} />;
    if (!data) return <LoadingState />;
    if (data.donations.length === 0) {
      return (
        <p className="px-4 py-3 text-sm text-muted-foreground md:px-5">
          Nothing yet.
        </p>
      );
    }
    return (
      <ul className="divide-y divide-border">
        {data.donations.map((donation) => (
          <li key={donation.id}>
            <RecordRow
              title={
                donation.covers_from && donation.covers_to
                  ? formatMonths(donation.covers_from, donation.covers_to)
                  : "One-time donation"
              }
              subtitle={`${formatDate(donation.donation_date)} · ${donation.branch_name}`}
              value={formatCurrency(donation.amount, donation.currency)}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <FormDialog
      title={current.name}
      description={current.branch_name}
      onClose={onClose}
    >
      <DetailList
        items={[
          {
            label: "Status",
            value: <StatusBadge {...getPaidBadge(current)} />,
          },
          {
            label: "Phone",
            value: current.phone ? (
              <a
                href={`tel:${current.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
              >
                {current.phone}
              </a>
            ) : (
              "—"
            ),
          },
          {
            label: "Total given",
            value: data ? getTotalGiven(data.donations) : "…",
          },
        ]}
      />

      {reminderUrl && (
        <Button variant="outline" asChild>
          <a href={reminderUrl} target="_blank" rel="noreferrer">
            <MessageCircle />
            Remind on WhatsApp
          </a>
        </Button>
      )}

      {current.paid_until && data && <DonorMonths donations={data.donations} />}

      <SectionCard title="Donations">{renderDonations()}</SectionCard>

      {canRecordInBranch(current.branch_id) && (
        <DialogFooter>
          <SubmitButton
            variant="outline"
            isSubmitting={updateDonor.isPending}
            onClick={() =>
              updateDonor.mutate(
                { id: current.id, input: { is_active: !current.is_active } },
                { onSuccess: onClose }
              )
            }
          >
            {current.is_active ? "Stopped donating" : "Donates again"}
          </SubmitButton>
          <Button disabled={updateDonor.isPending} onClick={onEdit}>
            <Pencil />
            Edit
          </Button>
        </DialogFooter>
      )}
    </FormDialog>
  );
}
