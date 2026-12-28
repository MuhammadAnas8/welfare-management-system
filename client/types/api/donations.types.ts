export interface Currency {
  code: string;
  name: string;
  symbol: string;
  is_active: boolean;
}

/** Item returned by the donations list */
export interface Donation {
  id: string;
  donor_name: string;
  donor_phone: string | null;
  amount: number;
  currency: string;
  branch_id: string;
  branch_name: string;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

export type TransferStatus = "pending" | "received" | "rejected";

export interface DonationTransfer {
  id: string;
  from_branch_id: string;
  to_branch_id: string;
  amount_original: number;
  currency_original: string;
  estimated_pkr: number;
  received_pkr: number | null;
  status: TransferStatus;
  submitted_by: string;
  received_by: string | null;
  submitted_at: string;
  received_at: string | null;
  notes: string | null;
}
