"use client";

import { Ban, Pencil } from "lucide-react";

import { FormDialog } from "@/components/forms/form-dialog";
import { DetailList } from "@/components/shared/detail-list";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Donation } from "@/types/api/donations.types";

import { isDonationLocked } from "../donations.utils";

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

  return (
    <FormDialog
      title={formatCurrency(donation.amount, donation.currency)}
      description={`Donation from ${donation.donor_name}`}
      onClose={onClose}
    >
      <DetailList
        items={[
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
          { label: "Branch", value: donation.branch_name },
          { label: "Recorded by", value: donation.created_by_name },
          { label: "Date", value: formatDate(donation.created_at) },
        ]}
      />

      {canManage && isLocked && (
        <p className="text-xs text-muted-foreground">
          Editing is locked after 7 days. To correct it, void it and record it
          again.
        </p>
      )}

      {canManage && (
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
