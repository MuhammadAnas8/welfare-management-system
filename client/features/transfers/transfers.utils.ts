import type { Status } from "@/components/shared/status-badge";
import { formatCurrency } from "@/lib/format";
import type { Transfer, TransferStatus } from "@/types/api/transfers.types";

export const TRANSFER_STATUS_LABELS: Record<TransferStatus & Status, string> = {
  requested: "Requested",
  pending: "On the way",
  received: "Received",
  rejected: "Rejected",
};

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
    : formatCurrency(transfer.requested_amount ?? 0, transfer.currency_received);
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
