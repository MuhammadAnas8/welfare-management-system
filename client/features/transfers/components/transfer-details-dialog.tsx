"use client";

import { FormDialog } from "@/components/forms/form-dialog";
import { DetailList } from "@/components/shared/detail-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Transfer } from "@/types/api/transfers.types";

import {
  formatRate,
  formatTransferAmount,
  getTransferTitle,
  TRANSFER_STATUS_LABELS,
} from "../transfers.utils";

interface TransferDetailsDialogProps {
  transfer: Transfer;
  onAssign: () => void;
  onReceive: () => void;
  onReject: () => void;
  onClose: () => void;
}

export function TransferDetailsDialog({
  transfer,
  onAssign,
  onReceive,
  onReject,
  onClose,
}: TransferDetailsDialogProps) {
  const { isHeadOffice, canManageBranch } = usePermissions();
  const { status, to_branch_id: receiverId } = transfer;

  const managesReceiver = receiverId
    ? canManageBranch(receiverId)
    : isHeadOffice;
  const canAssign = status === "requested" && isHeadOffice;
  const canReceive = status === "pending" && managesReceiver;
  const canReject =
    (status === "requested" && managesReceiver) ||
    (status === "pending" && isHeadOffice);

  const sent =
    transfer.amount_original !== null && transfer.currency_original
      ? { amount: transfer.amount_original, currency: transfer.currency_original }
      : null;
  const received =
    transfer.received_amount !== null
      ? { amount: transfer.received_amount, currency: transfer.currency_received }
      : null;
  const rate = sent && received ? formatRate(sent, received) : null;

  const items: { label: string; value: React.ReactNode }[] = [
    {
      label: "Status",
      value: (
        <StatusBadge status={status} label={TRANSFER_STATUS_LABELS[status]} />
      ),
    },
  ];
  if (transfer.requested_amount !== null) {
    items.push({
      label: "Asked for",
      value: formatCurrency(
        transfer.requested_amount,
        transfer.currency_received
      ),
    });
  }
  if (sent) {
    items.push({ label: "Sent", value: formatCurrency(sent.amount, sent.currency) });
  }
  if (received) {
    items.push({
      label: "Received",
      value: formatCurrency(received.amount, received.currency),
    });
  }
  if (rate) items.push({ label: "Rate", value: rate });
  if (transfer.notes) items.push({ label: "Note", value: transfer.notes });
  if (transfer.rejection_reason) {
    items.push({ label: "Reason", value: transfer.rejection_reason });
  }
  items.push(
    { label: "Started by", value: transfer.submitted_by_name ?? "—" },
    { label: "Date", value: formatDate(transfer.submitted_at) }
  );
  if (transfer.received_at) {
    items.push({
      label: "Received on",
      value: formatDate(transfer.received_at),
    });
  }

  return (
    <FormDialog
      title={formatTransferAmount(transfer)}
      description={getTransferTitle(transfer)}
      onClose={onClose}
    >
      <DetailList items={items} />

      {(canAssign || canReceive || canReject) && (
        <DialogFooter>
          {canReject && (
            <Button variant="destructive" onClick={onReject}>
              {status === "requested" && !isHeadOffice ? "Cancel request" : "Reject"}
            </Button>
          )}
          {canAssign && <Button onClick={onAssign}>Choose sender</Button>}
          {canReceive && <Button onClick={onReceive}>Confirm received</Button>}
        </DialogFooter>
      )}
    </FormDialog>
  );
}
