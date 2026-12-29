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
  getReceiverName,
  getTransferActions,
  getTransferTitle,
  TRANSFER_STATUS_LABELS,
} from "../transfers.utils";

interface TransferDetailsDialogProps {
  transfer: Transfer;
  onAssign: () => void;
  onReceive: () => void;
  onCorrect: () => void;
  onReject: () => void;
  onClose: () => void;
}

export function TransferDetailsDialog({
  transfer,
  onAssign,
  onReceive,
  onCorrect,
  onReject,
  onClose,
}: TransferDetailsDialogProps) {
  const permissions = usePermissions();
  const { status } = transfer;
  const {
    canAssign,
    canReceive,
    canReject,
    canCorrectSent,
    canCorrectReceived,
  } = getTransferActions(transfer, permissions);
  const canCorrect = canCorrectSent || canCorrectReceived;

  const sent =
    transfer.amount_original !== null && transfer.currency_original
      ? {
          amount: transfer.amount_original,
          currency: transfer.currency_original,
        }
      : null;
  const received =
    transfer.received_amount !== null
      ? {
          amount: transfer.received_amount,
          currency: transfer.currency_received,
        }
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
    items.push({
      label: "Sent",
      value: formatCurrency(sent.amount, sent.currency),
    });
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

      {status === "pending" && !canReceive && (
        <p className="rounded-lg bg-muted p-3 text-sm">
          Waiting for{" "}
          {transfer.to_branch_id
            ? `an admin of ${getReceiverName(transfer)}`
            : "Head Office"}{" "}
          to confirm the money.
        </p>
      )}

      {(canAssign || canReceive || canReject || canCorrect) && (
        <DialogFooter>
          {canReject && (
            <Button variant="destructive" onClick={onReject}>
              {status === "requested" && !permissions.isHeadOffice
                ? "Cancel request"
                : "Reject"}
            </Button>
          )}
          {canCorrect && (
            <Button variant="outline" onClick={onCorrect}>
              Correct
            </Button>
          )}
          {canAssign && <Button onClick={onAssign}>Choose sender</Button>}
          {canReceive && <Button onClick={onReceive}>Confirm</Button>}
        </DialogFooter>
      )}
    </FormDialog>
  );
}
