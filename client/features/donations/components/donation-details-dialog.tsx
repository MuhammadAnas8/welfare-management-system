"use client";

import { Ban, Pencil } from "lucide-react";

import { FormDialog } from "@/components/forms/form-dialog";
import { DetailList } from "@/components/shared/detail-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { formatMonths } from "@/lib/dates";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Donation } from "@/types/api/donations.types";

import { isDonationLocked, PAYMENT_METHOD_LABELS } from "../donations.utils";

interface DonationDetailsDialogProps {
  donation: Donation;
  canManage: boolean;
  onEdit: () => void;
  onVoid: () => void;
  onClose: () => void;
}

export function DonationDetailsDialog({
  donation,
  canManage,
  onEdit,
  onVoid,
  onClose,
}: DonationDetailsDialogProps) {
  const isLocked = isDonationLocked(donation);
  const { is_voided, donation_date, created_at, payment_method } = donation;

  return (
    <FormDialog
      title={formatCurrency(donation.amount, donation.currency)}
      description={`Donation from ${donation.donor_name}`}
      onClose={onClose}
    >
      <DetailList
        items={[
          ...(is_voided
            ? [
                { label: "Status", value: <StatusBadge status="voided" /> },
                { label: "Reason", value: donation.void_reason ?? "—" },
                { label: "Voided by", value: donation.voided_by_name ?? "—" },
                { label: "Voided on", value: formatDate(donation.voided_at) },
              ]
            : []),
          { label: "Date", value: formatDate(donation_date) },
          { label: "Given to", value: donation.branch_name },
          {
            label: "Pays for",
            value:
              donation.covers_from && donation.covers_to
                ? formatMonths(donation.covers_from, donation.covers_to)
                : "One-time donation",
          },
          {
            label: "Paid by",
            value: payment_method ? PAYMENT_METHOD_LABELS[payment_method] : "—",
          },
          {
            label: "Phone",
            value: donation.donor_phone ? (
              <a
                href={`tel:${donation.donor_phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
              >
                {donation.donor_phone}
              </a>
            ) : (
              "—"
            ),
          },
          { label: "Recorded by", value: donation.created_by_name },
          { label: "Recorded on", value: formatDate(created_at) },
        ]}
      />

      {canManage && !is_voided && isLocked && (
        <p className="text-xs text-muted-foreground">
          Editing is locked after 7 days. To correct it, void it and record it
          again.
        </p>
      )}

      {canManage && !is_voided && (
        <DialogFooter>
          <Button variant="destructive" onClick={onVoid}>
            <Ban />
            Void
          </Button>
          {!isLocked && (
            <Button onClick={onEdit}>
              <Pencil />
              Edit
            </Button>
          )}
        </DialogFooter>
      )}
    </FormDialog>
  );
}
