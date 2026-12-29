import type { PaginationParams } from "@/lib/api/response";

import type { CurrencyCode } from "./donations.types";

/**
 * requested: a branch asked for funds, and Head Office has not picked a sender
 * pending: sent, on the way
 */
export type TransferStatus = "requested" | "pending" | "received" | "rejected";

/** A null branch means Head Office */
export interface TransferRecord {
  id: string;
  from_branch_id: string | null;
  to_branch_id: string | null;
  /** What was asked for, in the receiver's currency */
  requested_amount: number | null;
  /** What was sent, in the sender's currency. null until someone is picked. */
  amount_original: number | null;
  currency_original: CurrencyCode | null;
  /** What arrived, in the receiver's currency */
  received_amount: number | null;
  currency_received: CurrencyCode;
  status: TransferStatus;
  notes: string | null;
  submitted_by: string;
  submitted_at: string;
  received_at: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
}

/** Item in the transfers list */
export interface Transfer extends TransferRecord {
  from_branch_name: string | null;
  to_branch_name: string | null;
  submitted_by_name?: string;
}

export interface TransferListParams extends PaginationParams {
  branch_id?: string;
}

/** Leave out a branch to mean Head Office */
export interface SendTransferInput {
  from_branch_id?: string;
  to_branch_id?: string;
  /** In the sender's currency */
  amount: number;
  notes?: string;
}

export interface RequestTransferInput {
  branch_id: string;
  /** In the branch's currency */
  amount: number;
  reason: string;
}

export type AssignTransferInput = Pick<
  SendTransferInput,
  "from_branch_id" | "amount"
>;
