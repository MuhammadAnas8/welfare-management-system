import type { Status } from "@/components/shared/status-badge";
import type { usePermissions } from "@/hooks/use-permissions";
import { isEditWindowOver } from "@/lib/dates";
import { formatCurrency } from "@/lib/format";
import type {
  Transfer,
  TransferFilterStatus,
  TransferStatus,
} from "@/types/api/transfers.types";

export const TRANSFER_STATUS_LABELS: Record<TransferStatus & Status, string> = {
  requested: "Requested",
  pending: "On the way",
  received: "Received",
  rejected: "Rejected",
};

export const TRANSFER_FILTER_LABELS: Record<TransferFilterStatus, string> = {
  to_confirm: "To confirm by you",
  ...TRANSFER_STATUS_LABELS,
};

type Permissions = Pick<
  ReturnType<typeof usePermissions>,
  "isHeadOffice" | "canManageBranch" | "canConfirmMoney"
>;

/** What the user can do with a transfer now. Mirrors the server's rules. */
export function getTransferActions(
  { status, from_branch_id, to_branch_id, received_at }: Transfer,
  { isHeadOffice, canManageBranch, canConfirmMoney }: Permissions
) {
  const isReceiver = canConfirmMoney(to_branch_id);
  const isReceived = status === "received";
  const isLocked = received_at !== null && isEditWindowOver(received_at);

  return {
    canAssign: status === "requested" && isHeadOffice,
    canReceive: status === "pending" && isReceiver,
    canReject:
      (status === "requested" && canManageBranch(to_branch_id)) ||
      (status === "pending" && isHeadOffice),
    canCorrectSent:
      (status === "pending" || isReceived) &&
      canManageBranch(from_branch_id) &&
      !isLocked,
    canCorrectReceived: isReceived && isReceiver && !isLocked,
  };
}

export function getSenderName(transfer: Transfer) {
  // Without an amount, nobody has been picked to send it
  if (transfer.amount_original === null) return null;
  return transfer.from_branch_name ?? "Head Office";
}

export function getReceiverName(transfer: Transfer) {
  return transfer.to_branch_name ?? "Head Office";
}

export function getTransferTitle(transfer: Transfer) {
  const sender = getSenderName(transfer);
  const receiver = getReceiverName(transfer);
  return sender ? `${sender} → ${receiver}` : `${receiver} needs funds`;
}

/** What was sent, or what was asked for while nothing has been sent */
export function formatTransferAmount(transfer: Transfer) {
  return transfer.amount_original !== null && transfer.currency_original
    ? formatCurrency(transfer.amount_original, transfer.currency_original)
    : formatCurrency(
        transfer.requested_amount ?? 0,
        transfer.currency_received
      );
}

/**
 * The real rate of a transfer between two currencies, such as "1 AED = Rs 75.50".
 * Read from the PKR side when there is one.
 */
export function formatRate(
  sent: { amount: number; currency: string },
  received: { amount: number; currency: string }
) {
  if (sent.currency === received.currency) return null;

  const [from, to] =
    sent.currency === "PKR" ? [received, sent] : [sent, received];
  const rate = Math.round((to.amount / from.amount) * 100) / 100;
  return `1 ${from.currency} = ${formatCurrency(rate, to.currency)}`;
}
