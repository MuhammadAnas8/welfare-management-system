import type { PaginationParams } from "@/lib/api/response";

export type CurrencyCode =
  | "AED"
  | "BHD"
  | "KWD"
  | "OMR"
  | "PKR"
  | "QAR"
  | "SAR"
  | "USD";

export interface Currency {
  code: CurrencyCode;
  name: string;
  symbol: string;
  is_active: boolean;
}

/** Item in the donations list. Voided donations are not listed. */
export interface Donation {
  id: string;
  donor_name: string;
  donor_phone: string | null;
  amount: number;
  currency: CurrencyCode;
  branch_id: string;
  branch_name: string;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

/** Returned by every other donation endpoint: void details, but no names */
export interface DonationRecord {
  id: string;
  branch_id: string;
  donor_name: string;
  donor_phone: string | null;
  amount: number;
  currency: CurrencyCode;
  is_voided: boolean;
  void_reason: string | null;
  voided_by: string | null;
  voided_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  /** Editing is blocked after this time; voiding is still allowed */
  edit_locked_at: string;
}

export interface DonationListParams extends PaginationParams {
  branch_id?: string;
}

export interface CreateDonationInput {
  branch_id: string;
  donor_name: string;
  donor_phone?: string;
  amount: number;
  currency: CurrencyCode;
}

export interface UpdateDonationInput {
  donor_name?: string;
  /** null clears it */
  donor_phone?: string | null;
  amount?: number;
  currency?: CurrencyCode;
}
