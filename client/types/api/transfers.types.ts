import type { PaginationParams } from "@/lib/api/response";

import type { CurrencyCode } from "./donations.types";

export type TransferStatus = "pending" | "received" | "rejected";

export interface DonationTransfer {
  id: string;
  from_branch_id: string;
  to_branch_id: string;
  amount_original: number;
  currency_original: CurrencyCode;
  estimated_pkr: number;
  received_pkr: number | null;
  status: TransferStatus;
  submitted_by: string;
  received_by: string | null;
  submitted_at: string;
  received_at: string | null;
  notes: string | null;
}

export interface TransferListParams extends PaginationParams {
  branch_id?: string;
}

export interface CreateTransferInput {
  from_branch_id: string;
  to_branch_id: string;
  amount_original: number;
  currency_original: CurrencyCode;
  estimated_pkr: number;
  notes?: string;
}
